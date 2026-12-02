import { connection } from "next/server";
import Link from "next/link";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { setBalance } from "./saldo-actions";
import { ProgressBar } from "@/components/ProgressBar";
import { StatusBadge } from "@/components/StatusBadge";
import { currentMonth, getDb, toClient, toExpense, toIncome, today } from "@/lib/db";
import { formatEuro } from "@/lib/format";
import { ensureRetainerItems } from "@/lib/generate";
import { addMonths } from "@/lib/months";
import { monthSummary, projectedTotal, type MonthSummary } from "@/lib/summary";

const sumYear = (items: ReturnType<typeof toIncome>[], exps: ReturnType<typeof toExpense>[], year: string): MonthSummary => {
  const zero: MonthSummary = { incassato: 0, fatturato: 0, daFatturare: 0, usciteAzienda: 0, uscitePersonali: 0, margine: 0, incassoMinimo: 0 };
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  return months.map((m) => monthSummary(items, exps, m)).reduce((a, s) => {
    const r = { ...a };
    (Object.keys(s) as (keyof MonthSummary)[]).forEach((k) => { r[k] = Math.round((a[k] + s[k]) * 100) / 100; });
    return r;
  }, zero);
};

export default async function Home({ searchParams }: { searchParams: Promise<{ m?: string; y?: string }> }) {
  await connection();
  const { m, y } = await searchParams;
  const yearMode = !!y && /^\d{4}$/.test(y);
  const month = m && /^\d{4}-\d{2}$/.test(m) ? m : currentMonth();
  const year = yearMode ? y! : month.slice(0, 4);

  const db = await getDb();
  await ensureRetainerItems();
  const [{ data: is }, { data: es }, { data: cs }, { data: bs }] = db
    ? await Promise.all([db.from("income_items").select("*"), db.from("expenses").select("*"), db.from("clients").select("*"), db.from("balances").select("*").order("balance_date", { ascending: false }).order("created_at", { ascending: false }).limit(1)])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
  const items = (is ?? []).map(toIncome);
  const exps = (es ?? []).map(toExpense);
  const names = new Map((cs ?? []).map(toClient).map((c) => [c.id, c.name]));

  const lastBalance = bs?.[0] ? { amount: Number(bs[0].amount), date: String(bs[0].balance_date) } : null;
  const total = projectedTotal(lastBalance?.amount ?? 0, items, exps, yearMode ? currentMonth() : month);
  const s = yearMode ? sumYear(items, exps, year) : monthSummary(items, exps, month);
  const daIncassare = Math.round((s.fatturato + s.daFatturare) * 100) / 100;
  const coverage = s.incassoMinimo > 0 ? s.incassato / s.incassoMinimo : 0;
  const recent = items.filter((i) => (yearMode ? i.month.startsWith(year) : i.month === month)).slice(0, 6);
  const label = yearMode ? year : new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
  const prev = yearMode ? `/?y=${Number(year) - 1}` : `/?m=${addMonths(month, -1)}`;
  const next = yearMode ? `/?y=${Number(year) + 1}` : `/?m=${addMonths(month, 1)}`;

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link href={prev} aria-label="Periodo precedente" className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line">‹</Link>
        <h1 className="text-xl font-bold capitalize tracking-tight">{label}</h1>
        <Link href={next} aria-label="Periodo successivo" className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line">›</Link>
      </div>
      <div className="mb-4 flex gap-2">
        <Link href={`/?m=${month}`} className={`flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${!yearMode ? "bg-brand" : "border border-line text-muted"}`}>Mese</Link>
        <Link href={`/?y=${year}`} className={`flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${yearMode ? "bg-brand" : "border border-line text-muted"}`}>Anno</Link>
      </div>

      {!db && <p className="mb-4 rounded-xl bg-warning/15 p-3 text-sm text-warning">Database non ancora collegato.</p>}

      <section className="hero-card mb-4 rounded-[var(--radius)] p-5">
        <p className="text-sm opacity-80">Incassato</p>
        <p className="num text-4xl font-extrabold tracking-tight">{formatEuro(s.incassato)}</p>
        <p className="mt-4 mb-1 text-xs opacity-80">{s.incassoMinimo > 0 ? `Copertura delle uscite: ${Math.round(coverage * 100)}% (servono ${formatEuro(s.incassoMinimo)})` : "Nessuna uscita in questo periodo"}</p>
        <ProgressBar value={coverage} label="Copertura delle uscite" />
      </section>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Card><p className="text-xs text-muted">Da incassare</p><p className="num text-lg font-bold text-warning">{formatEuro(daIncassare)}</p></Card>
        <Card><p className="text-xs text-muted">Uscite</p><p className="num text-lg font-bold text-negative">{formatEuro(s.incassoMinimo)}</p><p className="num text-xs text-muted">az. {formatEuro(s.usciteAzienda)} · pers. {formatEuro(s.uscitePersonali)}</p></Card>
        <Card className="col-span-2"><p className="text-xs text-muted">Margine previsto</p><p className={`num text-lg font-bold ${s.margine >= 0 ? "text-positive" : "text-negative"}`}>{formatEuro(s.margine)}</p></Card>
      </div>

      <h2 className="mb-2 font-semibold">Ultime voci</h2>
      {recent.length === 0 ? (
        <EmptyState title="Nessuna voce in questo periodo" text="Aggiungi entrate dalla scheda di un cliente." />
      ) : (
        <ul className="flex flex-col gap-2">
          {recent.map((i) => (
            <li key={i.id}>
              <Card className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0"><p className="truncate font-medium">{names.get(i.clientId) ?? "—"}</p><p className="truncate text-sm text-muted">{i.description || i.kind}</p></div>
                <div className="flex flex-col items-end gap-1"><p className="num font-bold">{formatEuro(i.amount)}</p><StatusBadge status={i.status} /></div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <section className="hero-card mt-6 rounded-[var(--radius)] p-5" aria-label="Totale previsto">
        <p className="text-sm opacity-80">Totale previsto</p>
        <p className="num text-4xl font-extrabold tracking-tight">{formatEuro(total.totale)}</p>
        <dl className="num mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
          <dt className="opacity-80">Saldo conto{lastBalance ? ` (al ${lastBalance.date})` : ""}</dt><dd className="text-right">{formatEuro(total.saldo)}</dd>
          <dt className="opacity-80">+ Ancora da incassare</dt><dd className="text-right">{formatEuro(total.daIncassare)}</dd>
          <dt className="opacity-80">− Uscite del mese</dt><dd className="text-right">{formatEuro(total.uscite)}</dd>
        </dl>
        {!lastBalance && <p className="mt-3 text-xs opacity-80">Imposta il saldo di partenza qui sotto.</p>}
      </section>

      <form action={setBalance} className="mt-3 flex flex-col gap-3">
        <h2 className="font-semibold">{lastBalance ? "Aggiorna il saldo del conto" : "Saldo attuale del conto"}</h2>
        <div className="grid grid-cols-2 gap-2">
          <input name="amount" required inputMode="decimal" placeholder="Saldo in €" className="h-12 rounded-2xl border border-line bg-surface px-4" />
          <input name="date" type="date" defaultValue={today()} className="h-12 rounded-2xl border border-line bg-surface px-3" />
        </div>
        <button className="h-12 rounded-full bg-brand font-semibold">Salva saldo</button>
      </form>
    </>
  );
}
