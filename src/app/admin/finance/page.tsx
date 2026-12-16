"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAdmin } from "@/components/admin/admin-context";
import { CategoriesPanel } from "@/components/admin/finance/categories-panel";
import { EntryForm, type EntryPreset } from "@/components/admin/finance/entry-form";
import { MissingProfits } from "@/components/admin/finance/missing-profits";
import { RecurringPanel } from "@/components/admin/finance/recurring-panel";
import { ReportPanel } from "@/components/admin/finance/report-panel";
import { Pager } from "@/components/admin/pager";
import { formatDay, formatEur } from "@/lib/format";
import { fileUrl, financePeriods, moneyClass, periodRange, signedEur, type FinancePeriod } from "@/lib/finance";
import type {
  FinanceCategory,
  FinanceEntry,
  FinanceEntryPage,
  FinanceKind,
  FinanceOrderProfit,
  FinanceSummary,
} from "@/lib/types";

type View = {
  period: FinancePeriod;
  from: string;
  to: string;
  kind: "" | FinanceKind;
  category: string;
  q: string;
  page: number;
};

const SIZE = 50;

function readView(p: URLSearchParams): View {
  const period = p.get("period");
  const kind = p.get("kind");
  const known = financePeriods.some(([k]) => k === period);
  return {
    period: known ? (period as FinancePeriod) : "month",
    from: p.get("from") ?? "",
    to: p.get("to") ?? "",
    kind: kind === "INCOME" || kind === "EXPENSE" ? kind : "",
    category: p.get("category") ?? "",
    q: p.get("q") ?? "",
    page: Math.max(0, Number(p.get("page")) || 0),
  };
}

function writeView(v: View): string {
  const p = new URLSearchParams();
  if (v.period !== "month") p.set("period", v.period);
  if (v.period === "custom") {
    if (v.from) p.set("from", v.from);
    if (v.to) p.set("to", v.to);
  }
  if (v.kind) p.set("kind", v.kind);
  if (v.category) p.set("category", v.category);
  if (v.q) p.set("q", v.q);
  if (v.page > 0) p.set("page", String(v.page));
  return p.toString();
}

function rangeOf(v: View): { from: string; to: string } | null {
  if (v.period === "custom") return v.from && v.to && v.from <= v.to ? { from: v.from, to: v.to } : null;
  return periodRange(v.period);
}

export default function AdminFinancePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Зареждане…</p>}>
      <AdminFinance />
    </Suspense>
  );
}

function AdminFinance() {
  const { adminFetch } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [view, setView] = useState<View>(() => readView(new URLSearchParams(searchParams.toString())));
  const [qInput, setQInput] = useState(view.q);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [entries, setEntries] = useState<FinanceEntryPage | null>(null);
  const [categories, setCategories] = useState<FinanceCategory[]>([]);
  const [missing, setMissing] = useState<FinanceOrderProfit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<EntryPreset | null>(null);
  const [reloads, setReloads] = useState(0);

  const range = useMemo(() => rangeOf(view), [view]);
  const reload = useCallback(() => setReloads((n) => n + 1), []);

  const change = (c: Partial<View>) => setView((v) => ({ ...v, page: 0, ...c }));

  useEffect(() => {
    const query = writeView(view);
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [view, router, pathname]);

  useEffect(() => {
    const t = setTimeout(() => qInput !== view.q && change({ q: qInput }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput]);

  useEffect(() => {
    if (!range) return;
    let cancelled = false;
    const p = new URLSearchParams({ from: range.from, to: range.to });
    adminFetch<FinanceSummary>(`/api/admin/finance/summary?${p}`)
      .then((r) => !cancelled && (setSummary(r), setError(null)))
      .catch((e: Error) => !cancelled && setError(e.message));
    adminFetch<FinanceCategory[]>("/api/admin/finance/categories")
      .then((r) => !cancelled && setCategories(r))
      .catch(() => undefined);
    adminFetch<FinanceOrderProfit[]>("/api/admin/finance/orders/profits?missing=true")
      .then((r) => !cancelled && setMissing(r))
      .catch(() => !cancelled && setMissing([]));
    return () => {
      cancelled = true;
    };
  }, [adminFetch, range, reloads]);

  useEffect(() => {
    if (!range) return;
    let cancelled = false;
    const p = new URLSearchParams({ from: range.from, to: range.to, page: String(view.page), size: String(SIZE) });
    if (view.kind) p.set("kind", view.kind);
    if (view.category) p.set("categoryId", view.category);
    if (view.q) p.set("q", view.q);
    adminFetch<FinanceEntryPage>(`/api/admin/finance/entries?${p}`)
      .then((r) => !cancelled && setEntries(r))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [adminFetch, range, view.kind, view.category, view.q, view.page, reloads]);

  const removeEntry = async (e: FinanceEntry) => {
    if (!window.confirm(`Да изтрия ли записа „${e.description || e.categoryName}“ (${formatEur(e.amountEur)})?`)) return;
    try {
      await adminFetch(`/api/admin/finance/entries/${e.id}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Грешка");
    }
  };

  const carProfitId = summary?.carProfitCategoryId ?? null;
  const filterCategories = categories.filter((c) => !view.kind || c.kind === view.kind);
  const csvHref = range ? `/api/admin/finance/entries.csv?from=${range.from}&to=${range.to}` : "#";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold">Приходи и разходи</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Записвате ръчно печалбата от колите и всички разходи (реклама, сървър, домейн, акаунти…). Сумите са в евро.
        </p>
      </div>

      {error && <p className="text-sm font-semibold text-danger">{error}</p>}

      {summary && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <section className="rounded-2xl border border-line bg-card p-5">
            <div className="text-xs font-semibold tracking-wide text-muted uppercase">Общо от началото</div>
            <div className={`mt-1 text-4xl font-extrabold ${moneyClass(summary.allTime.netEur)}`}>{signedEur(summary.allTime.netEur)}</div>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <span>
                Приходи: <b className="text-ok">{formatEur(summary.allTime.incomeEur)}</b>
              </span>
              <span>
                Разходи: <b className="text-danger">{formatEur(summary.allTime.expenseEur)}</b>
              </span>
            </div>
          </section>
          <section className="rounded-2xl border border-line bg-card p-5">
            <div className="text-xs font-semibold tracking-wide text-muted uppercase">
              Избран период · {formatDay(summary.from)} – {formatDay(summary.to)}
            </div>
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex justify-between">
                <dt>Приходи</dt>
                <dd className="font-bold text-ok">{formatEur(summary.period.incomeEur)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Разходи</dt>
                <dd className="font-bold text-danger">{formatEur(summary.period.expenseEur)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-1 text-base">
                <dt className="font-semibold">Резултат</dt>
                <dd className={`font-extrabold ${moneyClass(summary.period.netEur)}`}>{signedEur(summary.period.netEur)}</dd>
              </div>
            </dl>
          </section>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {financePeriods.map(([p, label]) => (
            <button
              key={p}
              type="button"
              onClick={() => change({ period: p })}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                view.period === p ? "bg-ink text-paper" : "bg-card ring-1 ring-line hover:ring-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {view.period === "custom" && (
          <div className="flex items-center gap-2">
            <input type="date" aria-label="От дата" value={view.from} onChange={(e) => change({ from: e.target.value })} className="field w-auto! py-1.5! text-xs!" />
            <span className="text-muted">–</span>
            <input type="date" aria-label="До дата" value={view.to} onChange={(e) => change({ to: e.target.value })} className="field w-auto! py-1.5! text-xs!" />
          </div>
        )}
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn-accent" onClick={() => setForm({ kind: "INCOME" })}>
            Добави приход
          </button>
          <button type="button" className="btn-primary" onClick={() => setForm({ kind: "EXPENSE" })}>
            Добави разход
          </button>
        </div>
      </div>
      {view.period === "custom" && !range && <p className="text-sm text-muted">Изберете начална и крайна дата.</p>}

      {form && (
        <EntryForm
          key={form.entry?.id ?? `new-${form.orderId ?? ""}-${form.kind}`}
          preset={form}
          categories={categories}
          carProfitCategoryId={carProfitId}
          onCancel={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}

      {missing.length > 0 && (
        <MissingProfits
          items={missing}
          onRecord={(o) => {
            setForm({
              kind: "INCOME",
              categoryId: carProfitId,
              orderId: o.orderId,
              amountEur: o.suggestedEur,
              description: o.orderTitle,
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}

      <section className="rounded-2xl border border-line bg-card p-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-base font-extrabold">Записи</h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="field w-auto! py-1.5! text-xs!"
              aria-label="Вид"
              value={view.kind}
              onChange={(e) => change({ kind: e.target.value as View["kind"], category: "" })}
            >
              <option value="">Приходи и разходи</option>
              <option value="INCOME">Само приходи</option>
              <option value="EXPENSE">Само разходи</option>
            </select>
            <select className="field w-auto! py-1.5! text-xs!" aria-label="Категория" value={view.category} onChange={(e) => change({ category: e.target.value })}>
              <option value="">Всички категории</option>
              {filterCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Търсене в описание, поръчка, клиент"
              aria-label="Търсене"
              className="field w-64! py-1.5! text-xs!"
            />
            <a href={csvHref} className="btn-ghost px-4! py-1.5! text-xs!">
              Изтегли CSV
            </a>
          </div>
        </div>
        {entries && (
          <>
            {entries.items.length > 0 && <Pager page={entries} onPage={(p) => change({ page: p })} noun="записа" />}
            <div className="overflow-x-auto">
              <table className="w-full min-w-3xl text-left text-sm">
                <thead className="text-xs text-muted uppercase">
                  <tr>
                    <th className="py-1.5 pr-3">Дата</th>
                    <th className="py-1.5 pr-3">Категория</th>
                    <th className="py-1.5 pr-3">Описание</th>
                    <th className="py-1.5 pr-3 text-right">Сума</th>
                    <th className="py-1.5" />
                  </tr>
                </thead>
                <tbody>
                  {entries.items.map((e) => (
                    <tr key={e.id} className="border-t border-line align-top">
                      <td className="py-2 pr-3 whitespace-nowrap">{formatDay(e.date)}</td>
                      <td className="py-2 pr-3">{e.categoryName}</td>
                      <td className="py-2 pr-3">
                        {e.description}
                        {e.orderId != null && (
                          <a href={`/admin/orders/${e.orderId}`} className="block text-xs text-muted underline">
                            {e.orderTitle ?? `Поръчка № ${e.orderId}`}
                          </a>
                        )}
                        {e.recurringId != null && <span className="block text-xs text-muted">Повтарящ се</span>}
                        {e.files.length > 0 && (
                          <span className="block text-xs">
                            {e.files.map((f) => (
                              <span key={f.id} className="mr-3 inline-block">
                                {f.fileName}{" "}
                                <a href={fileUrl(e.id, f.id)} target="_blank" rel="noreferrer" className="underline">
                                  отвори
                                </a>{" "}
                                <a href={fileUrl(e.id, f.id, true)} className="underline">
                                  изтегли
                                </a>
                              </span>
                            ))}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-right font-bold whitespace-nowrap">
                        <span className={e.kind === "INCOME" ? "text-ok" : "text-danger"}>
                          {e.kind === "INCOME" ? "+" : "−"}
                          {formatEur(e.amountEur)}
                        </span>
                        {e.originalAmount != null && (
                          <span className="block text-xs font-normal text-muted">
                            {e.originalAmount.toLocaleString("bg-BG")} {e.originalCurrency}
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          className="mr-3 font-semibold underline"
                          onClick={() => {
                            setForm({ kind: e.kind, entry: e });
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                        >
                          Редакция
                        </button>
                        <button type="button" className="font-semibold text-danger underline" onClick={() => removeEntry(e)}>
                          Изтрий
                        </button>
                      </td>
                    </tr>
                  ))}
                  {entries.items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-4 text-muted">
                        Няма записи за избраните филтри.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-line font-bold">
                    <td colSpan={3} className="py-2 pr-3">
                      Общо за филтъра: приходи <span className="text-ok">{formatEur(entries.incomeEur)}</span>, разходи{" "}
                      <span className="text-danger">{formatEur(entries.expenseEur)}</span>
                    </td>
                    <td className={`py-2 pr-3 text-right whitespace-nowrap ${moneyClass(entries.netEur)}`}>{signedEur(entries.netEur)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
            {entries.totalPages > 1 && <Pager page={entries} onPage={(p) => change({ page: p })} noun="записа" bottom />}
          </>
        )}
      </section>

      {summary && <ReportPanel summary={summary} />}

      <details className="rounded-2xl border border-line bg-card p-5">
        <summary className="cursor-pointer text-base font-extrabold">Категории</summary>
        <div className="mt-4">
          <CategoriesPanel categories={categories} onChanged={reload} />
        </div>
      </details>

      <details className="rounded-2xl border border-line bg-card p-5">
        <summary className="cursor-pointer text-base font-extrabold">Повтарящи се разходи (по желание)</summary>
        <div className="mt-4">
          <RecurringPanel categories={categories} />
        </div>
      </details>
    </div>
  );
}
