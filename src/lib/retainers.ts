import type { IncomeItem } from "./income";
import { addMonths, monthIndex } from "./months";

export type Retainer = {
  id: string;
  clientId: string;
  monthly: number;
  start: string; // YYYY-MM-DD
  end: string | null; // YYYY-MM-DD
  description: string;
};

export function monthsInRange(start: string, end: string | null, upTo: string): string[] {
  if (end && end < start) return [];
  const first = start.slice(0, 7);
  const last = end && end.slice(0, 7) < upTo ? end.slice(0, 7) : upTo;
  const out: string[] = [];
  for (let m = first; monthIndex(m) <= monthIndex(last); m = addMonths(m, 1)) out.push(m);
  return out;
}

export function missingRetainerItems(r: Retainer, existing: IncomeItem[], upTo: string): IncomeItem[] {
  const have = new Set(existing.filter((i) => i.retainerId === r.id).map((i) => i.month));
  return monthsInRange(r.start, r.end, upTo)
    .filter((m) => !have.has(m))
    .map((month) => ({
      id: "", clientId: r.clientId, retainerId: r.id, kind: "canone" as const,
      description: r.description, month, hours: null, rate: null, amount: r.monthly,
      status: "da_fatturare" as const, invoiceDate: null, paidDate: null,
    }));
}

export function projectRetainer(r: Retainer, from: string, months: number): { month: string; amount: number }[] {
  const upTo = addMonths(from, months - 1);
  return monthsInRange(r.start, r.end, upTo)
    .filter((m) => monthIndex(m) >= monthIndex(from))
    .map((month) => ({ month, amount: r.monthly }));
}
