export type IncomeStatus = "da_fatturare" | "fatturato" | "incassato";
export type IncomeKind = "ore" | "progetto" | "canone";

export type IncomeItem = {
  id: string;
  clientId: string;
  retainerId?: string | null;
  kind: IncomeKind;
  description: string;
  month: string; // YYYY-MM
  hours: number | null;
  rate: number | null;
  amount: number;
  status: IncomeStatus;
  invoiceDate: string | null;
  paidDate: string | null;
};

const cents = (n: number) => Math.round(n * 100) / 100;

export function computeAmount(kind: IncomeKind, hours: number | null, rate: number | null, fixed: number | null): number {
  if (kind === "ore") return cents((hours ?? 0) * (rate ?? 0));
  return cents(fixed ?? 0);
}

export function totalsByStatus(items: IncomeItem[]): Record<IncomeStatus, number> {
  const t: Record<IncomeStatus, number> = { da_fatturare: 0, fatturato: 0, incassato: 0 };
  for (const i of items) t[i.status] = cents(t[i.status] + i.amount);
  return t;
}
