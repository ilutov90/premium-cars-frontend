"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminApiError, useAdmin } from "../admin-context";
import { formatBytes, formatEur } from "@/lib/format";
import { fileUrl, todaySofia } from "@/lib/finance";
import type { FinanceCategory, FinanceEntry, FinanceEntryRequest, FinanceKind, FinanceOrderProfit } from "@/lib/types";

export interface EntryPreset {
  kind: FinanceKind;
  categoryId?: number | null;
  orderId?: number | null;
  amountEur?: number | null;
  description?: string | null;
  entry?: FinanceEntry;
}

/** Add or edit one income / expense entry, with its files. */
export function EntryForm({
  preset,
  categories,
  carProfitCategoryId,
  onSaved,
  onCancel,
}: {
  preset: EntryPreset;
  categories: FinanceCategory[];
  carProfitCategoryId: number | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { adminFetch } = useAdmin();
  const entry = preset.entry;
  const [kind, setKind] = useState<FinanceKind>(entry?.kind ?? preset.kind);
  const [date, setDate] = useState(entry?.date ?? todaySofia());
  const [categoryId, setCategoryId] = useState<string>(String(entry?.categoryId ?? preset.categoryId ?? ""));
  const [amount, setAmount] = useState(String(entry?.amountEur ?? preset.amountEur ?? ""));
  const [original, setOriginal] = useState(entry?.originalAmount != null ? String(entry.originalAmount) : "");
  const [currency, setCurrency] = useState(entry?.originalCurrency ?? "");
  const [description, setDescription] = useState(entry?.description ?? preset.description ?? "");
  const [orderId, setOrderId] = useState<number | null>(entry ? entry.orderId : (preset.orderId ?? null));
  const [files, setFiles] = useState<File[]>([]);
  const [existing, setExisting] = useState(entry?.files ?? []);
  const [orders, setOrders] = useState<FinanceOrderProfit[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options = useMemo(
    () => categories.filter((c) => c.kind === kind && (!c.archived || String(c.id) === categoryId)),
    [categories, kind, categoryId],
  );
  const isCarProfit = kind === "INCOME" && carProfitCategoryId != null && Number(categoryId) === carProfitCategoryId;

  useEffect(() => {
    if (!isCarProfit) return;
    adminFetch<FinanceOrderProfit[]>("/api/admin/finance/orders/profits?missing=false")
      .then(setOrders)
      .catch(() => setOrders([]));
  }, [adminFetch, isCarProfit]);

  const pickOrder = (value: string) => {
    if (!value) {
      setOrderId(null);
      return;
    }
    const id = Number(value);
    setOrderId(id);
    const o = orders.find((x) => x.orderId === id);
    if (o) {
      if (o.suggestedEur != null && !amount) setAmount(String(o.suggestedEur));
      if (!description && o.orderTitle) setDescription(o.orderTitle);
    }
  };

  const changeKind = (k: FinanceKind) => {
    setKind(k);
    setCategoryId("");
    setOrderId(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountEur = Number(amount.replace(",", "."));
    if (!categoryId) return setError("Изберете категория.");
    if (!Number.isFinite(amountEur) || amountEur <= 0) return setError("Сумата трябва да е по-голяма от 0.");
    const hasOriginal = original.trim() !== "" || currency.trim() !== "";
    const originalAmount = Number(original.replace(",", "."));
    if (hasOriginal && (!Number.isFinite(originalAmount) || originalAmount <= 0 || !/^[A-Za-z]{3}$/.test(currency.trim())))
      return setError("Оригиналната сума иска и 3-буквена валута (например USD), или оставете и двете празни.");
    const body: FinanceEntryRequest = {
      kind,
      categoryId: Number(categoryId),
      date,
      amountEur,
      originalAmount: hasOriginal ? originalAmount : null,
      originalCurrency: hasOriginal ? currency.trim().toUpperCase() : null,
      description: description.trim() || null,
      orderId: isCarProfit ? orderId : null,
    };
    setBusy(true);
    setError(null);
    try {
      const saved = await adminFetch<FinanceEntry>(entry ? `/api/admin/finance/entries/${entry.id}` : "/api/admin/finance/entries", {
        method: entry ? "PUT" : "POST",
        body: JSON.stringify(body),
      });
      for (const f of files) {
        const data = new FormData();
        data.append("file", f);
        await adminFetch(`/api/admin/finance/entries/${saved.id}/files`, { method: "POST", body: data });
      }
      onSaved();
    } catch (err) {
      setError(
        err instanceof AdminApiError && err.status === 409
          ? "За тази поръчка вече има записана печалба."
          : err instanceof Error
            ? err.message
            : "Грешка",
      );
      setBusy(false);
    }
  };

  const removeFile = async (fileId: number) => {
    if (!entry || !window.confirm("Да изтрия ли файла?")) return;
    try {
      await adminFetch(`/api/admin/finance/entries/${entry.id}/files/${fileId}`, { method: "DELETE" });
      setExisting((list) => list.filter((f) => f.id !== fileId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Грешка");
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-extrabold">
          {entry ? "Редакция на запис" : kind === "INCOME" ? "Добави приход" : "Добави разход"}
        </h2>
        {!entry && (
          <div className="flex gap-1.5">
            {(["INCOME", "EXPENSE"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => changeKind(k)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${kind === k ? "bg-ink text-paper" : "bg-card ring-1 ring-line hover:ring-ink"}`}
              >
                {k === "INCOME" ? "Приход" : "Разход"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label" htmlFor="f-date">
            Дата
          </label>
          <input id="f-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="f-cat">
            Категория
          </label>
          <select
            id="f-cat"
            required
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setOrderId(null);
            }}
            className="field"
          >
            <option value="">Изберете…</option>
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.archived ? " (архивирана)" : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-amount">
            Сума (EUR)
          </label>
          <input id="f-amount" required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="field" placeholder="0,00" />
        </div>
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <label className="label" htmlFor="f-orig">
              Оригинална сума
            </label>
            <input id="f-orig" inputMode="decimal" value={original} onChange={(e) => setOriginal(e.target.value)} className="field" placeholder="по желание" />
          </div>
          <div className="w-20">
            <label className="label" htmlFor="f-cur">
              Валута
            </label>
            <input id="f-cur" maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="field" placeholder="USD" />
          </div>
        </div>
      </div>
      {isCarProfit && (
        <div className="mt-3">
          <label className="label" htmlFor="f-order">
            Поръчка (по желание)
          </label>
          <select id="f-order" value={orderId ?? ""} onChange={(e) => pickOrder(e.target.value)} className="field">
            <option value="">Без поръчка</option>
            {orderId != null && !orders.some((o) => o.orderId === orderId) && <option value={orderId}>Поръчка № {orderId}</option>}
            {orders.map((o) => (
              <option key={o.orderId} value={o.orderId}>
                {o.orderTitle ?? `Поръчка № ${o.orderId}`}
                {o.customerName ? ` · ${o.customerName}` : ""}
                {o.suggestedEur != null ? ` · печалба ~${formatEur(o.suggestedEur)}` : ""}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="mt-3">
        <label className="label" htmlFor="f-desc">
          Описание
        </label>
        <input id="f-desc" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} className="field" />
      </div>
      <div className="mt-3">
        <label className="label" htmlFor="f-files">
          Файлове (фактура, снимка…)
        </label>
        <input
          id="f-files"
          type="file"
          multiple
          accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          className="block w-full text-sm"
        />
        {entry && existing.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm">
            {existing.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3">
                <span>
                  {f.fileName} <span className="text-muted">({formatBytes(f.size)})</span>
                </span>
                <a href={fileUrl(entry.id, f.id)} target="_blank" rel="noreferrer" className="font-semibold underline">
                  Отвори
                </a>
                <a href={fileUrl(entry.id, f.id, true)} className="font-semibold underline">
                  Изтегли
                </a>
                <button type="button" onClick={() => removeFile(f.id)} className="font-semibold text-danger underline">
                  Изтрий
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && <p className="mt-3 text-sm font-semibold text-danger">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={busy} className="btn-accent">
          {busy ? "Записвам…" : "Запази"}
        </button>
        <button type="button" onClick={onCancel} className="btn-ghost">
          Отказ
        </button>
      </div>
    </form>
  );
}
