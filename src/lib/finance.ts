import { toSofiaInput } from "./sofia-time";
import type { FinanceChannel } from "./types";

export type FinancePeriod = "month" | "prev-month" | "year" | "prev-year" | "custom";

export const financePeriods: [FinancePeriod, string][] = [
  ["month", "Този месец"],
  ["prev-month", "Предишен месец"],
  ["year", "Тази година"],
  ["prev-year", "Предишна година"],
  ["custom", "Свой период"],
];

export const channelLabels: Record<FinanceChannel, string> = { FACEBOOK: "Facebook / Instagram", GOOGLE: "Google" };

const pad = (n: number) => String(n).padStart(2, "0");

/** Today in Sofia as "yyyy-MM-dd". */
export function todaySofia(): string {
  return toSofiaInput(new Date()).slice(0, 10);
}

function lastDay(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The first and last day of a period, from the Sofia calendar. */
export function periodRange(period: Exclude<FinancePeriod, "custom">, today: string = todaySofia()): { from: string; to: string } {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  if (period === "month") return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(lastDay(y, m))}` };
  if (period === "prev-month") {
    const py = m === 1 ? y - 1 : y;
    const pm = m === 1 ? 12 : m - 1;
    return { from: `${py}-${pad(pm)}-01`, to: `${py}-${pad(pm)}-${pad(lastDay(py, pm))}` };
  }
  if (period === "year") return { from: `${y}-01-01`, to: `${y}-12-31` };
  return { from: `${y - 1}-01-01`, to: `${y - 1}-12-31` };
}

/** "+1 234,00 €" / "−1 234,00 €": the sign is always shown. */
export function signedEur(value: number): string {
  const abs = new Intl.NumberFormat("bg-BG", { style: "currency", currency: "EUR" }).format(Math.abs(value));
  return `${value < 0 ? "−" : "+"}${abs}`;
}

export const moneyClass = (value: number) => (value < 0 ? "text-danger" : "text-ok");

export function formatMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("bg-BG", { month: "short", year: "numeric", timeZone: "UTC" });
}

export const fileUrl = (entryId: number, fileId: number, download?: boolean) =>
  `/api/admin/finance/entries/${entryId}/files/${fileId}${download ? "?download=1" : ""}`;
