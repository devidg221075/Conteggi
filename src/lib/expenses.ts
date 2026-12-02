export type Expense = {
  id: string;
  description: string;
  amount: number;
  label: "azienda" | "personale";
  category: string;
  recurrence: "mensile" | "annuale" | "una_tantum";
  start: string; // YYYY-MM-DD
  end: string | null;
};

function daysInMonth(ym: string): number {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function occurrencesInMonth(e: Expense, month: string): string[] {
  const startMonth = e.start.slice(0, 7);
  if (month < startMonth) return [];
  const startDay = Number(e.start.slice(8, 10));
  const hit =
    e.recurrence === "una_tantum" ? month === startMonth
    : e.recurrence === "mensile" ? true
    : month.slice(5, 7) === e.start.slice(5, 7);
  if (!hit) return [];
  const day = Math.min(startDay, daysInMonth(month));
  const date = `${month}-${String(day).padStart(2, "0")}`;
  if (e.end && date > e.end) return [];
  return [date];
}

export function expensesTotal(list: Expense[], month: string, label?: "azienda" | "personale"): number {
  const sum = list
    .filter((e) => !label || e.label === label)
    .reduce((acc, e) => acc + e.amount * occurrencesInMonth(e, month).length, 0);
  return Math.round(sum * 100) / 100;
}
