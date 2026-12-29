"use client";

import { useEffect, useRef, useState } from "react";

/** The kept part of the turned photo, as shares (0..1) of its width and height. */
type Crop = { x: number; y: number; w: number; h: number };
type Corner = "nw" | "ne" | "sw" | "se";

const MIN = 0.08;
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** The largest crop of the shape in the middle of a `width` x `height` photo; null = the whole photo. */
function largest(width: number, height: number, aspect: number | null): Crop {
  if (!aspect) return { x: 0, y: 0, w: 1, h: 1 };
  const w = Math.min(1, (height * aspect) / width);
  const h = Math.min(1, width / aspect / height);
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

/** Moves one corner by (dx, dy) while the opposite one stays; `ratio` = h / w in shares, null = free. */
function resize(c: Crop, corner: Corner, dx: number, dy: number, ratio: number | null): Crop {
  const left = corner.endsWith("w");
  const top = corner.startsWith("n");
  const maxW = left ? c.x + c.w : 1 - c.x;
  const maxH = top ? c.y + c.h : 1 - c.y;
  let w = clamp(c.w + (left ? -dx : dx), Math.min(MIN, maxW), maxW);
  let h = clamp(c.h + (top ? -dy : dy), Math.min(MIN, maxH), maxH);
  if (ratio) {
    w = Math.min(Math.max(w, h / ratio), maxW, maxH / ratio);
    h = w * ratio;
  }
  return { x: left ? c.x + c.w - w : c.x, y: top ? c.y + c.h - h : c.y, w, h };
}

/** The photo turned by quarter turns to the right. */
function turned(photo: ImageBitmap, turns: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const side = turns % 2 === 1;
  canvas.width = side ? photo.height : photo.width;
  canvas.height = side ? photo.width : photo.height;
  const context = canvas.getContext("2d")!;
  // a transparent PNG gets a white background, not a black one
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((turns * Math.PI) / 2);
  context.drawImage(photo, -photo.width / 2, -photo.height / 2);
  return canvas;
}

/**
 * Crops and turns a photo in the browser. `src` must be on our own origin (another one's pixels cannot be read);
 * `aspect` fixes the shape. `onSave` gets the result as JPEG; when it fails the editor stays open with the reason.
 */
export function PhotoEditor({
  src,
  aspect,
  onSave,
  onClose,
}: {
  src: string;
  aspect: number | null;
  onSave: (photo: Blob) => Promise<void>;
  onClose: () => void;
}) {
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [turns, setTurns] = useState(0);
  const [crop, setCrop] = useState<Crop>({ x: 0, y: 0, w: 1, h: 1 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ x: number; y: number; from: Crop; corner: Corner | null } | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const stop = new AbortController();
    fetch(src, { signal: stop.signal, credentials: "same-origin" })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error())))
      .then((b) => createImageBitmap(b, { imageOrientation: "from-image" }))
      .then((p) => {
        if (stop.signal.aborted) return;
        setPhoto(p);
        setCrop(largest(p.width, p.height, aspect));
      })
      .catch(() => {
        if (!stop.signal.aborted) setError("Снимката не се зареди. Затворете и опитайте пак.");
      });
    return () => stop.abort();
  }, [src, aspect]);

  const width = photo ? (turns % 2 ? photo.height : photo.width) : 1;
  const height = photo ? (turns % 2 ? photo.width : photo.height) : 1;

  useEffect(() => {
    if (!photo || !shown.current) return;
    const canvas = shown.current;
    const from = turned(photo, turns);
    canvas.width = from.width;
    canvas.height = from.height;
    canvas.getContext("2d")!.drawImage(from, 0, 0);
  }, [photo, turns]);

  function turn(by: number) {
    if (!photo) return;
    const next = (turns + by + 4) % 4;
    setTurns(next);
    setCrop(next % 2 ? largest(photo.height, photo.width, aspect) : largest(photo.width, photo.height, aspect));
  }

  function start(e: React.PointerEvent<HTMLElement>, corner: Corner | null) {
    if (busy || drag.current) return; // a second finger does not take over
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, from: crop, corner };
  }

  function move(e: React.PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || !shown.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    e.stopPropagation();
    const box = shown.current.getBoundingClientRect();
    const dx = (e.clientX - d.x) / box.width;
    const dy = (e.clientY - d.y) / box.height;
    setCrop(
      d.corner
        ? resize(d.from, d.corner, dx, dy, aspect ? width / height / aspect : null)
        : { ...d.from, x: clamp(d.from.x + dx, 0, 1 - d.from.w), y: clamp(d.from.y + dy, 0, 1 - d.from.h) },
    );
  }

  const end = () => {
    drag.current = null;
  };

  async function save() {
    if (!photo) return;
    setBusy(true);
    setError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(crop.w * width));
      canvas.height = Math.max(1, Math.round(crop.h * height));
      canvas
        .getContext("2d")!
        .drawImage(turned(photo, turns), -Math.round(crop.x * width), -Math.round(crop.y * height));
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
      if (!blob) throw new Error("Снимката не може да се обработи");
      await onSave(blob);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Грешка");
      setBusy(false);
    }
  }

  const changed = turns !== 0 || crop.w < 0.999 || crop.h < 0.999;
  const corners: [Corner, string][] = [
    ["nw", "-top-3.5 -left-3.5 cursor-nwse-resize"],
    ["ne", "-top-3.5 -right-3.5 cursor-nesw-resize"],
    ["sw", "-bottom-3.5 -left-3.5 cursor-nesw-resize"],
    ["se", "-right-3.5 -bottom-3.5 cursor-nwse-resize"],
  ];

  return (
    <dialog
      ref={dialog}
      aria-label="Редактиране на снимка"
      className="m-auto w-full max-w-3xl rounded-2xl bg-card p-4 text-ink backdrop:bg-ink/60 sm:p-5"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2 className="text-lg font-extrabold">Редактиране на снимка</h2>
      <p className="mt-1 text-sm text-muted">
        Издърпайте ъглите, за да изрежете, и местете рамката.
        {aspect ? " Формата е тази, в която главната снимка се вижда на сайта." : ""} Старата снимка се заменя.
      </p>
      <div className="mt-4 grid min-h-40 place-items-center overflow-hidden rounded-xl bg-paper p-4 select-none">
        {photo ? (
          <div className="relative">
            <canvas ref={shown} className="block max-h-[55vh] max-w-full" />
            <div className="absolute inset-0 overflow-hidden">
              <div
                className="absolute shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]"
                style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
              />
            </div>
            <div
              data-crop
              className="absolute cursor-move touch-none border-2 border-white outline outline-ink/40"
              style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
              onPointerDown={(e) => start(e, null)}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
            >
              {corners.map(([corner, place]) => (
                <span
                  key={corner}
                  data-corner={corner}
                  className={`absolute grid size-7 touch-none place-items-center ${place}`}
                  onPointerDown={(e) => start(e, corner)}
                  onPointerMove={move}
                  onPointerUp={end}
                  onPointerCancel={end}
                >
                  <span className="size-3.5 rounded-full border-2 border-white bg-accent" />
                </span>
              ))}
            </div>
          </div>
        ) : (
          !error && <p className="text-sm text-muted">Зареждане…</p>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-accent-dark">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-ghost px-3! py-2! text-sm!" disabled={busy || !photo} onClick={() => turn(-1)}>
          ↺ Наляво
        </button>
        <button type="button" className="btn-ghost px-3! py-2! text-sm!" disabled={busy || !photo} onClick={() => turn(1)}>
          ↻ Надясно
        </button>
        <span className="hidden text-xs text-muted sm:inline">
          {photo ? `${Math.round(crop.w * width)} × ${Math.round(crop.h * height)} px` : ""}
        </span>
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn-ghost px-4! py-2! text-sm!" disabled={busy} onClick={onClose}>
            Отказ
          </button>
          <button type="button" className="btn-primary px-4! py-2! text-sm!" disabled={busy || !photo || !changed} onClick={save}>
            {busy ? "Момент…" : "Запази снимката"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
