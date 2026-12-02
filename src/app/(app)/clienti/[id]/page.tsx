import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { currentMonth, getDb, toClient, toIncome, toRetainer } from "@/lib/db";
import { ensureRetainerItems } from "@/lib/generate";
import { CanoneSection } from "./canone-form";
import { formatEuro } from "@/lib/format";
import { monthRange } from "@/lib/months";
import { effectiveHourly } from "@/lib/hours";
import { formatHours } from "@/lib/format";
import { totalsByStatus, type IncomeStatus } from "@/lib/income";
import { addIncome, removeIncome, setStatus } from "../actions";

const NEXT: Record<IncomeStatus, { to: IncomeStatus; label: string } | null> = {
  da_fatturare: { to: "fatturato", label: "Segna fatturato" },
  fatturato: { to: "incassato", label: "Segna incassato" },
  incassato: null,
};

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const db = await getDb();
  if (!db) notFound();
  await ensureRetainerItems();
  const month = currentMonth();
  const [{ data: c }, { data: is }, { data: rs }, { data: hs }] = await Promise.all([
    db.from("clients").select("*").eq("id", id).maybeSingle(),
    db.from("income_items").select("*").eq("client_id", id).order("month", { ascending: false }),
    db.from("retainers").select("*").eq("client_id", id),
    db.from("time_entries").select("hours, entry_date").eq("client_id", id).gte("entry_date", monthRange(month).from).lt("entry_date", monthRange(month).to),
  ]);
  if (!c) notFound();
  const client = toClient(c);
  const items = (is ?? []).map(toIncome);
  const t = totalsByStatus(items);
  const add = addIncome.bind(null, id);
  const monthHours = (hs ?? []).reduce((a, h) => a + Number(h.hours), 0);
  const monthIncome = items.filter((i) => i.month === month).reduce((a, i) => a + i.amount, 0);
  const hourly = effectiveHourly(monthIncome, monthHours);

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-tight">{client.name}</h1>
      <div className="mb-6 grid grid-cols-3 gap-2">
        {(["da_fatturare", "fatturato", "incassato"] as const).map((s) => (
          <Card key={s} className="p-3">
            <StatusBadge status={s} />
            <p className="num mt-2 text-base font-bold">{formatEuro(t[s])}</p>
          </Card>
        ))}
      </div>

      <Card className="mb-6 flex items-center justify-between">
        <div><p className="text-xs text-muted">Ore questo mese</p><p className="num text-lg font-bold">{formatHours(monthHours)}</p></div>
        <div className="text-right"><p className="text-xs text-muted">€/ora reale</p><p className="num text-lg font-bold">{hourly === null ? "—" : `${formatEuro(hourly)}/h`}</p></div>
      </Card>

      <CanoneSection clientId={id} retainers={(rs ?? []).map(toRetainer)} />

      <h2 className="mb-2 font-semibold">Voci</h2>
      {items.length === 0 ? (
        <EmptyState title="Nessuna voce" text="Aggiungi ore, un progetto o un canone." />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((i) => {
            const nx = NEXT[i.status];
            return (
              <li key={i.id}>
                <Card className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{i.description || i.kind}</p>
                      <p className="text-sm text-muted">{i.month} · {i.kind}</p>
                    </div>
                    <p className="num font-bold">{formatEuro(i.amount)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={i.status} />
                    <div className="flex gap-2">
                      {nx && (
                        <form action={setStatus.bind(null, i.id, id, nx.to)}>
                          <button className="min-h-11 rounded-full bg-brand px-3 text-sm font-semibold text-white">{nx.label}</button>
                        </form>
                      )}
                      <form action={removeIncome.bind(null, i.id, id)}>
                        <button className="min-h-11 rounded-xl border border-line px-3 text-sm text-negative">Elimina</button>
                      </form>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <form action={add} className="mt-6 flex flex-col gap-3">
        <h2 className="font-semibold">Nuova voce</h2>
        <select name="kind" className="h-12 rounded-2xl border border-line bg-surface px-3" defaultValue="ore">
          <option value="ore">Ore a tariffa</option>
          <option value="progetto">Progetto a corpo</option>
          <option value="canone">Canone (voce singola)</option>
        </select>
        <input name="description" placeholder="Descrizione" className="h-12 rounded-2xl border border-line bg-surface px-4" />
        <input name="month" type="month" defaultValue={currentMonth()} className="h-12 rounded-2xl border border-line bg-surface px-4" />
        <div className="grid grid-cols-3 gap-2">
          <input name="hours" inputMode="decimal" placeholder="Ore" className="h-12 rounded-2xl border border-line bg-surface px-3" />
          <input name="rate" inputMode="decimal" defaultValue={client.defaultRate ?? ""} placeholder="€/h" className="h-12 rounded-2xl border border-line bg-surface px-3" />
          <input name="amount" inputMode="decimal" placeholder="Importo" className="h-12 rounded-2xl border border-line bg-surface px-3" />
        </div>
        <p className="text-xs text-muted">Per «Ore» l&apos;importo è ore × tariffa; per progetto e canone vale l&apos;importo.</p>
        <button className="h-12 rounded-full bg-brand font-semibold text-white">Aggiungi voce</button>
      </form>
    </>
  );
}
