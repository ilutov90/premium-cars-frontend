"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdmin } from "../admin-context";
import { formatDay, formatEur } from "@/lib/format";
import { todaySofia } from "@/lib/finance";
import type { FinanceCategory, FinanceFrequency, FinanceRecurring, FinanceRecurringRequest } from "@/lib/types";

const months = ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"];

function emptyForm(): FinanceRecurringRequest {
  return {
    kind: "EXPENSE",
    categoryId: 0,
    amountEur: 0,
    description: null,
    frequency: "MONTHLY",
    dayOfMonth: 1,
    month: null,
    startDate: todaySofia(),
    endDate: null,
    active: true,
  };
}

/** Optional repeating entries (a server, a domain …): the backend makes each due entry once a day. */
export function RecurringPanel({ categories }: { categories: FinanceCategory[] }) {
  const { adminFetch } = useAdmin();
  const [items, setItems] = useState<FinanceRecurring[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FinanceRecurringRequest | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");

  const load = useCallback(() => {
    adminFetch<FinanceRecurring[]>("/api/admin/finance/recurring")
      .then((r) => {
        setItems(r);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [adminFetch]);

  useEffect(load, [load]);

  const set = <K extends keyof FinanceRecurringRequest>(k: K, v: FinanceRecurringRequest[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const open = (r?: FinanceRecurring) => {
    setError(null);
    setEditId(r?.id ?? null);
    setForm(r ? { ...r } : emptyForm());
    setAmount(r ? String(r.amountEur) : "");
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const amountEur = Number(amount.replace(",", "."));
    if (!form.categoryId) return setError("Изберете категория.");
    if (!Number.isFinite(amountEur) || amountEur <= 0) return setError("Сумата трябва да е по-голяма от 0.");
    const body: FinanceRecurringRequest = {
      kind: form.kind,
      categoryId: form.categoryId,
      amountEur,
      description: form.description?.trim() || null,
      frequency: form.frequency,
      dayOfMonth: form.dayOfMonth,
      month: form.frequency === "YEARLY" ? (form.month ?? 1) : null,
      startDate: form.startDate,
      endDate: form.endDate || null,
      active: form.active,
    };
    try {
      await adminFetch(editId != null ? `/api/admin/finance/recurring/${editId}` : "/api/admin/finance/recurring", {
        method: editId != null ? "PUT" : "POST",
        body: JSON.stringify(body),
      });
      setForm(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Грешка");
    }
  };

  const toggle = async (r: FinanceRecurring) => {
    try {
      await adminFetch(`/api/admin/finance/recurring/${r.id}`, { method: "PUT", body: JSON.stringify({ ...r, active: !r.active }) });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Грешка");
    }
  };

  const remove = async (r: FinanceRecurring) => {
    if (!window.confirm("Да изтрия ли повтарящия се разход? Вече направените записи остават.")) return;
    try {
      await adminFetch(`/api/admin/finance/recurring/${r.id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Грешка");
    }
  };

  const options = form ? categories.filter((c) => c.kind === form.kind && (!c.archived || c.id === form.categoryId)) : [];

  return (
    <div>
      <p className="mb-3 max-w-3xl text-sm text-muted">
        Не е задължително. Ако имате разход, който се повтаря (сървър, домейн, абонамент), добавете го тук и системата сама
        ще записва по един запис за всеки срок. Записите остават редактируеми.
      </p>
      {error && <p className="mb-3 text-sm font-semibold text-danger">{error}</p>}
      {items && items.length > 0 && (
        <ul className="mb-4 divide-y divide-line rounded-xl border border-line">
          {items.map((r) => (
            <li key={r.id} className={`flex flex-wrap items-center gap-3 px-3 py-2 text-sm ${r.active ? "" : "text-muted"}`}>
              <span className="min-w-48 flex-1">
                <span className="font-semibold">{r.categoryName}</span>
                {r.description ? ` · ${r.description}` : ""}
                <span className="block text-xs text-muted">
                  {r.frequency === "MONTHLY" ? `всеки месец на ${r.dayOfMonth}.` : `всяка година на ${r.dayOfMonth} ${months[(r.month ?? 1) - 1]}`}
                  {" · от "}
                  {formatDay(r.startDate)}
                  {r.endDate ? ` до ${formatDay(r.endDate)}` : ""}
                  {r.active && r.nextDate ? ` · следващ: ${formatDay(r.nextDate)}` : ""}
                </span>
              </span>
              <span className={`font-bold ${r.kind === "INCOME" ? "text-ok" : "text-danger"}`}>{formatEur(r.amountEur)}</span>
              <button type="button" className="font-semibold underline" onClick={() => toggle(r)}>
                {r.active ? "Спри" : "Пусни"}
              </button>
              <button type="button" className="font-semibold underline" onClick={() => open(r)}>
                Редакция
              </button>
              <button type="button" className="font-semibold text-danger underline" onClick={() => remove(r)}>
                Изтрий
              </button>
            </li>
          ))}
        </ul>
      )}
      {items && items.length === 0 && !form && <p className="mb-3 text-sm text-muted">Няма повтарящи се разходи.</p>}
      {!form && (
        <button type="button" className="btn-ghost" onClick={() => open()}>
          Добави повтарящ се запис
        </button>
      )}
      {form && (
        <form onSubmit={save} className="rounded-xl border border-line p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label" htmlFor="r-kind">
                Вид
              </label>
              <select
                id="r-kind"
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value as FinanceRecurringRequest["kind"], categoryId: 0 })}
                className="field"
              >
                <option value="EXPENSE">Разход</option>
                <option value="INCOME">Приход</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="r-cat">
                Категория
              </label>
              <select id="r-cat" value={form.categoryId || ""} onChange={(e) => set("categoryId", Number(e.target.value))} className="field">
                <option value="">Изберете…</option>
                {options.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="r-amount">
                Сума (EUR)
              </label>
              <input id="r-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="r-desc">
                Описание
              </label>
              <input id="r-desc" maxLength={500} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="r-freq">
                Повтаря се
              </label>
              <select
                id="r-freq"
                value={form.frequency}
                onChange={(e) => setForm({ ...form, frequency: e.target.value as FinanceFrequency, month: e.target.value === "YEARLY" ? (form.month ?? 1) : null })}
                className="field"
              >
                <option value="MONTHLY">Всеки месец</option>
                <option value="YEARLY">Всяка година</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="r-day">
                Ден от месеца (1–28)
              </label>
              <input
                id="r-day"
                type="number"
                min={1}
                max={28}
                value={form.dayOfMonth}
                onChange={(e) => set("dayOfMonth", Math.min(28, Math.max(1, Number(e.target.value) || 1)))}
                className="field"
              />
            </div>
            {form.frequency === "YEARLY" && (
              <div>
                <label className="label" htmlFor="r-month">
                  Месец
                </label>
                <select id="r-month" value={form.month ?? 1} onChange={(e) => set("month", Number(e.target.value))} className="field">
                  {months.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="label" htmlFor="r-start">
                От дата
              </label>
              <input id="r-start" type="date" required value={form.startDate} onChange={(e) => set("startDate", e.target.value)} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="r-end">
                До дата (по желание)
              </label>
              <input id="r-end" type="date" value={form.endDate ?? ""} onChange={(e) => set("endDate", e.target.value || null)} className="field" />
            </div>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} />
            Активен
          </label>
          <div className="mt-4 flex gap-2">
            <button type="submit" className="btn-accent">
              Запази
            </button>
            <button type="button" className="btn-ghost" onClick={() => setForm(null)}>
              Отказ
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
