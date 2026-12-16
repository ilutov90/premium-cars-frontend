import Link from "next/link";
import { formatDay, formatEur } from "@/lib/format";
import type { FinanceOrderProfit } from "@/lib/types";

export function MissingProfits({ items, onRecord }: { items: FinanceOrderProfit[]; onRecord: (o: FinanceOrderProfit) => void }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="mb-1 text-base font-extrabold">Продадени коли без записана печалба</h2>
      <p className="mb-3 text-sm text-muted">Договорени поръчки, за които още няма приход „Печалба от кола“.</p>
      <ul className="divide-y divide-line">
        {items.map((o) => (
          <li key={o.orderId} className="flex flex-wrap items-center gap-3 py-2 text-sm">
            <span className="min-w-56 flex-1">
              <Link href={`/admin/orders/${o.orderId}`} className="font-semibold underline">
                {o.orderTitle ?? `Поръчка № ${o.orderId}`}
              </Link>
              <span className="block text-xs text-muted">
                {o.customerName ?? "Без име"}
                {o.contractDate ? ` · договор ${formatDay(o.contractDate)}` : ""}
                {o.agreedPriceEur != null ? ` · цена ${formatEur(o.agreedPriceEur)}` : ""}
              </span>
            </span>
            <span className="text-muted">Предложена печалба: {o.suggestedEur != null ? formatEur(o.suggestedEur) : "—"}</span>
            <button type="button" className="btn-ghost px-4! py-1.5!" onClick={() => onRecord(o)}>
              Запиши печалба
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
