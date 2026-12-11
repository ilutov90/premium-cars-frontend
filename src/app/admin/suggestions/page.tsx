"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/admin-context";
import { CarImage } from "@/components/car-image";
import { formatDate, formatEur, formatKm, fuelShortLabels, sourceLabels } from "@/lib/format";
import type { FuelType, PostSuggestion, PostSuggestions } from "@/lib/types";

export default function AdminSuggestionsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Зареждане…</p>}>
      <AdminSuggestions />
    </Suspense>
  );
}

function reasons(s: PostSuggestion): string {
  const parts: string[] = [];
  if (s.inquiries > 0) parts.push(`${s.inquiries} запитвания`);
  if (s.posted > 0) parts.push(`публикували сме ${s.posted} такива`);
  if (s.removed > 0) parts.push(`${s.removed} изчезнали`);
  return parts.join(" · ");
}

function AdminSuggestions() {
  const { adminFetch } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [data, setData] = useState<PostSuggestions | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    adminFetch<PostSuggestions>("/api/admin/suggestions")
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    try {
      setData(await adminFetch<PostSuggestions>("/api/admin/suggestions/refresh", { method: "POST" }));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Грешка");
    } finally {
      setRefreshing(false);
    }
  }

  async function dismiss(carId: number) {
    try {
      await adminFetch(`/api/admin/suggestions/${carId}/dismiss`, { method: "POST" });
      setData((d) =>
        d && { ...d, sources: d.sources.map((g) => ({ ...g, items: g.items.filter((i) => i.carId !== carId) })) },
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Грешка");
    }
  }

  const wanted = searchParams.get("source");
  const group = data?.sources.find((g) => g.source === wanted) ?? data?.sources[0];

  function pick(source: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("source", source);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl">
          <h1 className="text-xl font-extrabold">Предложения за публикуване</h1>
          <p className="mt-1 text-sm text-muted">
            Коли на сайта, които още не са публикувани никъде, подбрани по търсенето на модела (запитвания, наши
            публикации, изчезнали обяви) и най-ниската цена за модела. Обновява се всеки ден в 07:30.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {data?.generatedAt && <span className="text-muted">Обновено: {formatDate(data.generatedAt)}</span>}
          <button type="button" className="btn-ghost" onClick={refresh} disabled={refreshing}>
            {refreshing ? "Обновяване…" : "Обнови сега"}
          </button>
        </div>
      </div>

      {error && <p className="mt-4 text-sm font-semibold text-danger">{error}</p>}
      {!data && !error && <p className="mt-6 text-sm text-muted">Зареждане…</p>}

      {data && (
        <>
          <div className="mt-6 flex flex-wrap gap-1 border-b border-line pb-3">
            {data.sources.map((g) => (
              <button
                key={g.source}
                type="button"
                onClick={() => pick(g.source)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${g.source === group?.source ? "bg-ink text-paper" : "hover:bg-ink/5"}`}
              >
                {sourceLabels[g.source]} ({g.items.length})
              </button>
            ))}
          </div>

          {!group || group.items.length === 0 ? (
            <p className="mt-6 text-sm text-muted">Няма предложения за този сайт.</p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {group.items.map((s) => (
                <Card key={s.carId} s={s} onDismiss={() => dismiss(s.carId)} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Card({ s, onDismiss }: { s: PostSuggestion; onDismiss: () => void }) {
  const fuel = s.fuelType ? (fuelShortLabels[s.fuelType as FuelType] ?? s.fuelType) : null;
  const meta = [s.year, s.mileageKm != null ? formatKm(s.mileageKm) : null, fuel].filter(Boolean).join(" · ");
  const why = reasons(s);
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-card">
      <CarImage src={s.coverUrl} alt={s.title} className="aspect-[4/3] w-full object-cover" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="font-bold leading-snug">{s.title}</h2>
        {meta && <p className="text-sm text-muted">{meta}</p>}
        <p className="text-lg font-extrabold">{formatEur(s.priceEur)}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          {s.belowAvgPct > 0 && (
            <span className="rounded-full bg-ok/10 px-2 py-0.5 text-ok">−{s.belowAvgPct}% под средната</span>
          )}
          {s.priceDropEur != null && s.priceDropEur > 0 && (
            <span className="rounded-full bg-accent/10 px-2 py-0.5 text-accent-dark">
              Цената падна с {formatEur(s.priceDropEur)}
            </span>
          )}
        </div>
        {s.modelAvgPriceEur != null && (
          <p className="text-xs text-muted">средна за модела: {formatEur(s.modelAvgPriceEur)}</p>
        )}
        {why && <p className="text-xs text-muted">{why}</p>}
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          <Link href={`/admin/cars/${s.carId}`} className="btn-primary">
            Публикувай
          </Link>
          <a href={`/cars/${s.slug}`} target="_blank" rel="noreferrer" className="btn-ghost">
            Виж в сайта
          </a>
          <button type="button" className="btn-ghost" onClick={onDismiss}>
            Не предлагай
          </button>
        </div>
      </div>
    </div>
  );
}
