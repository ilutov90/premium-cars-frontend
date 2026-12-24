"use client";

import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/admin-context";
import { Pager } from "@/components/admin/pager";
import { formatDate, statusLabels } from "@/lib/format";
import type { AutoImportPhotoGap, AutoImportPhotoGaps, PageResponse } from "@/lib/types";

type Problem = NonNullable<NonNullable<AutoImportPhotoGaps["signIn"]>["problem"]>;

const problems: Record<Problem, string> = {
  NOT_CONFIGURED: "няма записани потребител и парола",
  WRONG_PASSWORD: "autowini не приема потребителя или паролата",
  PASSWORD_CHANGE: "autowini иска да смените паролата: влезте в сайта им, сменете я и запишете новата във Vault",
  TOO_MANY_ATTEMPTS: "твърде много опити за вход",
  REFUSED: "защитата на autowini отказва входа",
  FAILED: "входът не успя",
};

/** The cars imported with only some of their listing's photos: how many, whether the sign-in works, and which. */
export function MissingPhotos({ base, gaps }: { base: string; gaps: AutoImportPhotoGaps }) {
  const { signIn } = gaps;
  const [open, setOpen] = useState(false);
  const failed = signIn?.problem ?? null;
  return (
    <div
      className={`mt-3 rounded-xl p-3 text-sm ring-1 ${gaps.waiting > 0 || failed ? "bg-warn/10 ring-warn/40" : "bg-paper ring-line"}`}
    >
      <p className="font-semibold">
        Коли с непълни снимки: {gaps.waiting.toLocaleString("bg-BG")}
        {gaps.stuck > 0 && (
          <span className="text-accent-dark"> · {gaps.stuck.toLocaleString("bg-BG")} след 3 и повече опита</span>
        )}
        {gaps.completed > 0 && (
          <span className="text-ok"> · {gaps.completed.toLocaleString("bg-BG")} допълнени за 7 дни</span>
        )}
      </p>
      <p className="mt-1 text-muted">
        Без вход autowini показва само първите 5 снимки. Останалите се допълват автоматично, до 30 на кола; опитите
        продължават, докато станат.
      </p>
      {signIn && (
        <p className={`mt-1 ${failed ? "font-semibold text-accent-dark" : "text-ok"}`}>
          {failed
            ? `Входът в autowini не работи (${formatDate(signIn.at)}): ${problems[failed] ?? "входът не успя"}.${
                signIn.retryAt ? ` Нов опит след ${formatDate(signIn.retryAt)}.` : ""
              }`
            : `Входът в autowini работи (последно ${formatDate(signIn.at)}${signIn.browser ? ", през браузър" : ""}).`}
        </p>
      )}
      {gaps.waiting > 0 && (
        <button type="button" className="mt-2 font-semibold text-accent hover:underline" onClick={() => setOpen(!open)}>
          {open ? "Скрий колите" : "Покажи колите"}
        </button>
      )}
      {open && gaps.waiting > 0 && <GapList base={base} />}
    </div>
  );
}

function GapList({ base }: { base: string }) {
  const { adminFetch } = useAdmin();
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<AutoImportPhotoGap> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminFetch<PageResponse<AutoImportPhotoGap>>(`${base}/missing-photos?page=${page}&size=50`)
      .then((r) => {
        if (cancelled) return;
        if (r.items.length === 0 && page > 0) {
          setPage(0); // completed meanwhile: that page is gone
          return;
        }
        setData(r);
        setError(null);
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [adminFetch, base, page]);

  if (error) return <p className="mt-2 text-accent-dark">{error}</p>;
  if (!data) return <p className="mt-2 text-muted">Зареждане…</p>;
  return (
    <div className="mt-3">
      {data.items.length > 0 && <Pager page={data} onPage={setPage} noun="коли" />}
      <ul className="divide-y divide-line">
        {data.items.map((c) => (
          <li key={c.carId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-1.5">
            <span className="min-w-0">
              <a
                href={`/admin/cars/${c.carId}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-accent hover:underline"
              >
                {c.title}
              </a>{" "}
              <span className="text-muted">
                № {c.carId} · {statusLabels[c.status]} · от {formatDate(c.notedAt)}
              </span>
            </span>
            <span className="text-muted">
              {c.photos} от {c.total ?? "?"} снимки
              {c.attempts > 0 && ` · ${c.attempts} ${c.attempts === 1 ? "опит" : "опита"}`}
              {c.lastTryAt && ` · последно ${formatDate(c.lastTryAt)}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
