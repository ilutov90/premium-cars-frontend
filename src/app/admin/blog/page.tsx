"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/admin-context";
import { CarImage } from "@/components/car-image";
import { formatDate, formatDateOnly } from "@/lib/format";
import type { AdminBlogRow } from "@/lib/types";

/** "Блог": every article, drafts too, the last changed first. */
export default function AdminBlogPage() {
  const { adminFetch } = useAdmin();
  const [items, setItems] = useState<AdminBlogRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<AdminBlogRow[]>("/api/admin/blog")
      .then(setItems)
      .catch((e: Error) => setError(e.message));
  }, [adminFetch]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Блог</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Статии за сайта. Клиентите виждат само публикуваните на{" "}
            <Link href="/blog" target="_blank" className="font-semibold text-accent hover:underline">
              /blog
            </Link>
            , а последните три са и на началната страница.
          </p>
        </div>
        <Link href="/admin/blog/new" className="btn-primary px-4! py-2! text-sm!">
          + Нова статия
        </Link>
      </div>
      {error && <p className="mb-3 text-sm text-accent-dark">{error}</p>}
      {!items && !error && <p className="text-sm text-muted">Зареждане…</p>}
      {items?.length === 0 && <p className="text-sm text-muted">Още няма статии. Натиснете „+ Нова статия“.</p>}
      <ul className="space-y-3">
        {items?.map((a) => (
          <li key={a.id} className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4">
            <CarImage src={a.coverUrl} alt="" className="h-16 w-28 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <Link href={`/admin/blog/${a.id}`} className="font-bold break-words hover:text-accent">
                {a.title}
              </Link>
              <p className="text-xs text-muted">
                {a.published ? (
                  <span className="font-semibold text-ok">На сайта</span>
                ) : (
                  <span className="font-semibold text-warn">{a.publishedAt ? "Скрита" : "Чернова"}</span>
                )}
                {a.publishedAt && ` · публикувана ${formatDateOnly(a.publishedAt)}`} · променена {formatDate(a.updatedAt)}
              </p>
            </div>
            {a.published && (
              <Link
                href={`/blog/${a.slug}`}
                target="_blank"
                className="hidden text-sm font-semibold text-muted hover:text-ink sm:block"
              >
                Виж ↗
              </Link>
            )}
            <Link href={`/admin/blog/${a.id}`} className="btn-ghost px-4! py-1.5! text-sm!">
              Промени
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
