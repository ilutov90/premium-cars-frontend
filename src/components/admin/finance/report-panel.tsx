import { formatEur } from "@/lib/format";
import { channelLabels, formatMonth, moneyClass, signedEur } from "@/lib/finance";
import type { FinanceSummary } from "@/lib/types";

const dash = (v: number | null) => (v == null ? "—" : formatEur(v));

export function ReportPanel({ summary }: { summary: FinanceSummary }) {
  const maxMonth = Math.max(1, ...summary.byMonth.flatMap((m) => [m.incomeEur, m.expenseEur]));
  const bars = (kind: "INCOME" | "EXPENSE") => {
    const rows = summary.byCategory.filter((c) => c.kind === kind);
    const total = rows.reduce((s, r) => s + r.amountEur, 0);
    return { rows, total };
  };
  const income = bars("INCOME");
  const expense = bars("EXPENSE");

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-card p-5">
        <h2 className="mb-3 text-base font-extrabold">По месеци</h2>
        <div className="mb-3 flex gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-ok" /> Приходи
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-danger" /> Разходи
          </span>
        </div>
        <div className="overflow-x-auto">
          <div className="flex min-w-max items-end gap-4">
            {summary.byMonth.map((m) => (
              <div key={m.month} className="flex w-20 flex-col items-center">
                <div className="flex h-36 w-full items-end justify-center gap-1">
                  <div
                    className="w-1/2 rounded-t bg-ok"
                    style={{ height: `${m.incomeEur > 0 ? Math.max(2, (m.incomeEur / maxMonth) * 100) : 0}%` }}
                    title={`Приходи: ${formatEur(m.incomeEur)}`}
                  />
                  <div
                    className="w-1/2 rounded-t bg-danger"
                    style={{ height: `${m.expenseEur > 0 ? Math.max(2, (m.expenseEur / maxMonth) * 100) : 0}%` }}
                    title={`Разходи: ${formatEur(m.expenseEur)}`}
                  />
                </div>
                <div className="mt-1 text-xs font-semibold">{formatMonth(m.month)}</div>
                <div className={`text-xs font-bold ${moneyClass(m.netEur)}`}>{signedEur(m.netEur)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        {([
          ["Приходи по категории", income, "bg-ok"],
          ["Разходи по категории", expense, "bg-danger"],
        ] as const).map(([title, { rows, total }, color]) => (
          <div key={title} className="rounded-2xl border border-line bg-card p-5">
            <h2 className="mb-3 text-base font-extrabold">{title}</h2>
            {rows.length === 0 ? (
              <p className="text-sm text-muted">Няма записи за периода.</p>
            ) : (
              <ul className="space-y-2">
                {rows.map((r) => {
                  const share = total > 0 ? (r.amountEur / total) * 100 : 0;
                  return (
                    <li key={r.categoryId} className="text-sm">
                      <div className="flex justify-between gap-3">
                        <span className="font-semibold">{r.name}</span>
                        <span>
                          {formatEur(r.amountEur)} <span className="text-muted">· {share.toFixed(0)}%</span>
                        </span>
                      </div>
                      <span className="mt-1 block h-2 rounded bg-paper">
                        <span className={`block h-2 rounded ${color}`} style={{ width: `${Math.max(1, share)}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </section>

      <section className="overflow-x-auto rounded-2xl border border-line bg-card p-5">
        <h2 className="mb-3 text-base font-extrabold">Реклама: цена на запитване и продажба</h2>
        <table className="w-full min-w-xl text-left text-sm">
          <thead className="text-xs text-muted uppercase">
            <tr>
              <th className="py-1.5 pr-3">Канал</th>
              <th className="py-1.5 pr-3 text-right">Похарчено</th>
              <th className="py-1.5 pr-3 text-right">Запитвания</th>
              <th className="py-1.5 pr-3 text-right">Поръчки</th>
              <th className="py-1.5 pr-3 text-right">Цена на запитване</th>
              <th className="py-1.5 text-right">Цена на поръчка</th>
            </tr>
          </thead>
          <tbody>
            {summary.channels.map((c) => (
              <tr key={c.channel} className="border-t border-line">
                <td className="py-2 pr-3 font-semibold">{channelLabels[c.channel]}</td>
                <td className="py-2 pr-3 text-right">{formatEur(c.spendEur)}</td>
                <td className="py-2 pr-3 text-right">{c.inquiries}</td>
                <td className="py-2 pr-3 text-right">{c.orders}</td>
                <td className="py-2 pr-3 text-right">{dash(c.costPerInquiryEur)}</td>
                <td className="py-2 text-right">{dash(c.costPerOrderEur)}</td>
              </tr>
            ))}
            {summary.channels.length === 0 && (
              <tr>
                <td colSpan={6} className="py-3 text-muted">
                  Няма данни. Отбележете рекламен канал на категориите за реклама.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
