import { today } from "@/lib/db";
import { formatEuro } from "@/lib/format";
import type { Retainer } from "@/lib/retainers";
import { Card } from "@/components/Card";
import { addRetainer, endRetainer } from "../actions";

export function CanoneSection({ clientId, retainers }: { clientId: string; retainers: Retainer[] }) {
  const add = addRetainer.bind(null, clientId);
  return (
    <section className="mb-6">
      <h2 className="mb-2 font-semibold">Canoni mensili</h2>
      {retainers.map((r) => (
        <Card key={r.id} className="mb-2 flex items-center justify-between gap-3">
          <div>
            <p className="font-medium">{r.description}</p>
            <p className="text-sm text-muted">dal {r.start}{r.end ? ` al ${r.end}` : " · in corso"}</p>
          </div>
          <div className="flex items-center gap-2">
            <p className="num font-bold">{formatEuro(r.monthly)}/mese</p>
            {!r.end && (
              <form action={endRetainer.bind(null, r.id, clientId)}>
                <button className="min-h-11 rounded-full border border-line px-3 text-sm">Termina</button>
              </form>
            )}
          </div>
        </Card>
      ))}
      <form action={add} className="flex flex-col gap-3">
        <input name="description" placeholder="Descrizione (es. Manutenzione sito)" className="h-12 rounded-2xl border border-line bg-surface px-4" />
        <div className="grid grid-cols-2 gap-2">
          <input name="monthly" required inputMode="decimal" placeholder="€ al mese" className="h-12 rounded-2xl border border-line bg-surface px-4" />
          <input name="start" required type="date" defaultValue={today()} className="h-12 rounded-2xl border border-line bg-surface px-3" />
        </div>
        <button className="h-12 rounded-full bg-brand font-semibold">Aggiungi canone</button>
        <p className="text-xs text-muted">Le voci mensili si creano da sole. Le ore registrate servono solo a calcolare il €/ora reale.</p>
      </form>
    </section>
  );
}
