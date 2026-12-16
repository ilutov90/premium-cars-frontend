"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdmin } from "./admin-context";
import { formatDate } from "@/lib/format";
import {
  defaultTemplates,
  fbGroupLink,
  renderTemplate,
  templatesFrom,
  templateValues,
  type TemplateKind,
} from "@/lib/post-template";
import type { AdminCar, FbGroupShare, PostSettings, PostTemplate } from "@/lib/types";

export const FB_GROUPS_PANEL_ID = "fb-groups-panel";

const MAX_PHOTOS = 10;

/** Copies text: the clipboard API, else a selected textarea (older or non-secure contexts). */
async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // fall through to the textarea
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("Неуспешно копиране");
}

/**
 * "Сподели в Facebook групи": Facebook has no API for groups, so the admin posts by hand. The panel copies the text
 * (with the group's own link) and opens the group; it only remembers where the car was shared.
 */
export function FbGroupsPanel({ car }: { car: AdminCar }) {
  const { adminFetch } = useAdmin();
  const [shares, setShares] = useState<FbGroupShare[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [templates, setTemplates] = useState<Record<TemplateKind, string>>(defaultTemplates);
  const [settings, setSettings] = useState<PostSettings | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | "photos" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    adminFetch<FbGroupShare[]>(`/api/admin/cars/${car.id}/fb-group-shares`)
      .then(setShares)
      .catch(() => setUnavailable(true));
    adminFetch<PostTemplate[]>("/api/admin/post-templates")
      .then((list) => setTemplates(templatesFrom(list)))
      .catch(() => undefined);
    adminFetch<PostSettings>("/api/admin/post-settings").then(setSettings).catch(() => setSettings(null));
  }, [adminFetch, car.id]);

  if (unavailable || shares === null) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  const values = templateValues(car, origin, settings, "FACEBOOK");
  // the text is shown with the generic link; each group's own link replaces it when copying
  const genericLink = values.link;
  const body = text ?? renderTemplate(templates.FACEBOOK, values);
  const textFor = (groupId: number): string => {
    if (!genericLink || !origin) return body;
    return body.split(genericLink).join(fbGroupLink(origin, car.slug, groupId));
  };

  const sharedCount = shares.filter((s) => s.sharedAt).length;

  function update(next: FbGroupShare) {
    setShares((list) => (list ? list.map((s) => (s.groupId === next.groupId ? next : s)) : list));
  }

  async function mark(groupId: number) {
    const next = await adminFetch<FbGroupShare>(`/api/admin/cars/${car.id}/fb-group-shares/${groupId}`, { method: "PUT" });
    update(next);
  }

  async function copyAndOpen(share: FbGroupShare) {
    setBusy(share.groupId);
    setMessage(null);
    // Copy is started and the tab opened in the same click: a popup blocker may refuse window.open after an await.
    const copied = copyText(textFor(share.groupId));
    window.open(share.url, "_blank", "noopener");
    try {
      await copied;
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Неуспешно копиране" });
      setBusy(null);
      return;
    }
    try {
      await mark(share.groupId);
      setMessage({ ok: true, text: `Текстът е копиран. В „${share.name}“ го поставете и публикувайте от името на страницата.` });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Грешка при отбелязването" });
    } finally {
      setBusy(null);
    }
  }

  async function toggle(share: FbGroupShare) {
    setBusy(share.groupId);
    setMessage(null);
    try {
      if (share.sharedAt) {
        await adminFetch<void>(`/api/admin/cars/${car.id}/fb-group-shares/${share.groupId}`, { method: "DELETE" });
        update({ ...share, sharedAt: null, sharedBy: null });
      } else {
        await mark(share.groupId);
      }
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Грешка" });
    } finally {
      setBusy(null);
    }
  }

  async function downloadPhotos() {
    setBusy("photos");
    setMessage(null);
    try {
      for (const [i, img] of car.images.slice(0, MAX_PHOTOS).entries()) {
        const res = await fetch(img.fileUrl);
        if (!res.ok) throw new Error(`Снимка ${i + 1} не се зареди (${res.status})`);
        const blob = await res.blob();
        const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${car.slug}-${String(i + 1).padStart(2, "0")}.${ext}`;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Грешка" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <section id={FB_GROUPS_PANEL_ID} className="scroll-mt-24 rounded-2xl border border-line bg-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-bold">Сподели в Facebook групи</h2>
        <Link href="/admin/templates#fb-groups" className="text-xs font-semibold text-accent hover:underline">
          Групи
        </Link>
      </div>

      {shares.length === 0 ? (
        <p className="text-sm text-muted">
          Няма активни групи.{" "}
          <Link href="/admin/templates#fb-groups" className="font-semibold text-accent hover:underline">
            Добавете групи в „Шаблони“
          </Link>
          .
        </p>
      ) : (
        <>
          <p className="mb-2 text-xs text-muted">
            Facebook не позволява автоматично публикуване в групи: текстът се копира, групата се отваря и постът се
            пуска на ръка от името на страницата. Линкът в текста е със собствен UTM за всяка група.
          </p>
          <textarea
            value={body}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            className="field text-xs"
            aria-label="Текст за групите"
          />
          {text !== null && (
            <button type="button" className="mt-1 text-xs font-semibold text-accent hover:underline" onClick={() => setText(null)}>
              Върни текста от шаблона
            </button>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {car.images.length > 0 && (
              <button type="button" className="btn-ghost px-3! py-1.5! text-xs!" disabled={busy !== null} onClick={downloadPhotos}>
                {busy === "photos" ? "Сваляне…" : "Изтегли снимките"}
              </button>
            )}
            <span className="text-xs font-semibold text-muted">
              Споделена в {sharedCount} от {shares.length} групи
            </span>
          </div>

          <ul className="mt-3 divide-y divide-line">
            {shares.map((s) => (
              <li key={s.groupId} className="py-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold break-words">{s.name}</p>
                    {s.note && <p className="text-xs break-words text-muted">{s.note}</p>}
                    {s.sharedAt && <p className="text-xs font-semibold text-ok">Споделено на {formatDate(s.sharedAt)}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <button
                      type="button"
                      className="btn-primary px-3! py-1.5! text-xs!"
                      disabled={busy !== null}
                      onClick={() => copyAndOpen(s)}
                    >
                      Копирай и отвори
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-muted hover:underline"
                      disabled={busy !== null}
                      onClick={() => toggle(s)}
                    >
                      {s.sharedAt ? "Махни отметката" : "Отбележи"}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {message && (
        <p className={`mt-3 text-sm font-semibold break-words ${message.ok ? "text-ok" : "text-warn"}`}>{message.text}</p>
      )}
    </section>
  );
}
