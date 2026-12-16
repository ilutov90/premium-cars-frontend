"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdmin } from "./admin-context";
import { formatEur } from "@/lib/format";
import { todaySofia } from "@/lib/finance";
import type { FinanceOrderProfit } from "@/lib/types";

/** "Печалба" block of an agreed order: records the car's profit as an income entry. Renders nothing when the finance API is missing. */
export function OrderProfit({ orderId, title }: { orderId: number; title?: string | null }) {
  const { adminFetch } = useAdmin();
  const [profit, setProfit] = useState<FinanceOrderProfit | null>(null);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todaySofia());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    adminFetch<FinanceOrderProfit>(`/api/admin/finance/orders/${orderId}/profit`)
      .then((p) => {
        setProfit(p);
        if (p.suggestedEur != null) setAmount((a) => a || String(p.suggestedEur));
      })
      .catch(() => setProfit(null));
  }, [adminFetch, orderId]);

  useEffect(load, [load]);

  if (!profit) return null;

  const record = async () => {
    const value = Number(amount.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) return setError("Сумата трябва да е по-голяма от 0.");
    setBusy(true);
    setError(null);
    try {
      await adminFetch("/api/admin/finance/entries", {
        method: "POST",
        body: JSON.stringify({
          kind: "INCOME",
          categoryId: profit.carProfitCategoryId,
          date,
          amountEur: value,
          originalAmount: null,
          originalCurrency: null,
          description: profit.orderTitle ?? title ?? null,
          orderId,
        }),
      });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Грешка");
    } finally {
      setBusy(false);
    }
  };

  return (
    <fieldset className="rounded-2xl border border-line bg-card p-5">
      <legend className="px-1 text-sm font-bold">Печалба</legend>
      {profit.entryId != null ? (
        <p className="text-sm">
          Записана печалба: <b className="text-ok">{profit.entryAmountEur != null ? formatEur(profit.entryAmountEur) : "да"}</b>{" "}
          <Link href="/admin/finance" className="font-semibold underline">
            Приходи и разходи
          </Link>
        </p>
      ) : (
        <div>
          <p className="mb-2 text-sm text-muted">
            Печалбата от тази кола още не е записана{profit.suggestedEur != null ? `; предложение: ${formatEur(profit.suggestedEur)}` : ""}.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="label" htmlFor="op-amount">
                Печалба (EUR)
              </label>
              <input id="op-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="field w-40!" />
            </div>
            <div>
              <label className="label" htmlFor="op-date">
                Дата
              </label>
              <input id="op-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field w-auto!" />
            </div>
            <button type="button" disabled={busy} onClick={record} className="btn-accent">
              {busy ? "Записвам…" : "Запиши печалба"}
            </button>
          </div>
          {error && <p className="mt-2 text-sm font-semibold text-danger">{error}</p>}
        </div>
      )}
    </fieldset>
  );
}
