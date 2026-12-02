import { expensesTotal, type Expense } from "./expenses";
import type { IncomeItem } from "./income";
import { addMonths } from "./months";
import { projectRetainer, type Retainer } from "./retainers";

const cents = (n: number) => Math.round(n * 100) / 100;

export type MonthSummary = {
  incassato: number; fatturato: number; daFatturare: number;
  usciteAzienda: number; uscitePersonali: number; margine: number; incassoMinimo: number;
};

export function monthSummary(items: IncomeItem[], expenses: Expense[], month: string): MonthSummary {
  const mine = items.filter((i) => i.month === month);
  const by = (s: IncomeItem["status"]) => cents(mine.filter((i) => i.status === s).reduce((a, i) => a + i.amount, 0));
  const incassato = by("incassato"), fatturato = by("fatturato"), daFatturare = by("da_fatturare");
  const usciteAzienda = expensesTotal(expenses, month, "azienda");
  const uscitePersonali = expensesTotal(expenses, month, "personale");
  const uscite = cents(usciteAzienda + uscitePersonali);
  return { incassato, fatturato, daFatturare, usciteAzienda, uscitePersonali, margine: cents(incassato + fatturato + daFatturare - uscite), incassoMinimo: uscite };
}

export function forecast(retainers: Retainer[], expenses: Expense[], from: string, months: number) {
  return Array.from({ length: months }, (_, k) => {
    const month = addMonths(from, k);
    const entrate = cents(retainers.flatMap((r) => projectRetainer(r, month, 1)).reduce((a, p) => a + p.amount, 0));
    const uscite = expensesTotal(expenses, month);
    return { month, entrate, uscite, saldo: cents(entrate - uscite) };
  });
}

/** Quanto avrei: saldo del conto + tutto ciò che resta da incassare (fatturato o da fatturare) − uscite del mese. */
export function projectedTotal(saldo: number, items: IncomeItem[], expenses: Expense[], month: string) {
  const daIncassare = cents(items.filter((i) => i.status !== "incassato").reduce((a, i) => a + i.amount, 0));
  const uscite = expensesTotal(expenses, month);
  return { saldo: cents(saldo), daIncassare, uscite, totale: cents(saldo + daIncassare - uscite) };
}
