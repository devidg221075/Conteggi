export function effectiveHourly(income: number, hours: number): number | null {
  if (!(hours > 0)) return null;
  return Math.round((income / hours) * 100) / 100;
}

export function recentClients(entries: { clientId: string; date: string }[], limit: number): string[] {
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const out: string[] = [];
  for (const e of sorted) {
    if (!out.includes(e.clientId)) out.push(e.clientId);
    if (out.length >= limit) break;
  }
  return out;
}
