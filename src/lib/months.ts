/** Aritmetica su stringhe "YYYY-MM" (niente Date: nessuno slittamento di fuso). */
export function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number);
  const idx = y * 12 + (m - 1) + n;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export function monthIndex(ym: string): number {
  const [y, m] = ym.split("-").map(Number);
  return y * 12 + (m - 1);
}

/** [from, to) in date YYYY-MM-DD: evita l'errore dei "31" nei mesi corti. */
export function monthRange(ym: string): { from: string; to: string } {
  return { from: `${ym}-01`, to: `${addMonths(ym, 1)}-01` };
}
