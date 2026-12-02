export type ImportRow = {
  raw: unknown[];
  client: string | null;
  description: string;
  rate: number | null;
  hours: number | null;
  amount: number;
  month: string | null; // YYYY-MM
};

export function parseNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const cleaned = v.replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

const text = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v.trim() : null);

function monthOf(v: unknown): string | null {
  const s = v instanceof Date ? v.toISOString() : typeof v === "string" ? v : "";
  const m = /^(\d{4})-(\d{2})/.exec(s);
  return m ? `${m[1]}-${m[2]}` : null;
}

const isClientToken = (s: string) => /^[A-Z0-9][A-Z0-9 &.'-]*$/.test(s);
const SKIP = /^(stato attuale|totale|cliente)\b/i;

/** Colonne del foglio: 0 descrizione, 1 data, 2 tariffa, 3 ore, 4 cliente/etichetta, 5 importo, 10 importo "comune". */
export function mapRows(rows: unknown[][]): { incomes: ImportRow[]; expenses: ImportRow[]; ignored: number } {
  const incomes: ImportRow[] = [];
  const expenses: ImportRow[] = [];
  let ignored = 0;

  for (const raw of rows) {
    const c0 = text(raw[0]), c4 = text(raw[4]);
    if (raw.every((c) => c === null || c === undefined || c === "" || c === " ")) { ignored++; continue; }
    if ((c0 && SKIP.test(c0)) || (c4 && SKIP.test(c4))) { if (c0 && /^cliente/i.test(c0)) continue; ignored++; continue; }

    const sectionRow = !c0 && parseNumber(raw[2]) === null && parseNumber(raw[3]) === null && c4 !== null;
    if (sectionRow) {
      const amount = parseNumber(raw[5]) ?? parseNumber(raw[10]);
      if (amount === null || amount === 0) { ignored++; continue; }
      const base = { raw, client: null, description: c4!, rate: null, hours: null, month: monthOf(raw[1]) };
      if (amount < 0) expenses.push({ ...base, amount: Math.abs(amount) });
      else incomes.push({ ...base, amount });
      continue;
    }

    const amount = parseNumber(raw[5]);
    if (!(amount !== null && amount > 0) || (!c0 && !c4)) { ignored++; continue; }
    const client = c4 && isClientToken(c4) ? c4 : null;
    incomes.push({
      raw, client,
      description: [c0, client ? null : c4].filter(Boolean).join(" — "),
      rate: parseNumber(raw[2]), hours: parseNumber(raw[3]), amount, month: monthOf(raw[1]),
    });
  }
  return { incomes, expenses, ignored };
}
