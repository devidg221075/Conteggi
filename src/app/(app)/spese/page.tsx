import { connection } from "next/server";
import Link from "next/link";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { currentMonth, getDb, toExpense } from "@/lib/db";
import { expensesTotal, occurrencesInMonth } from "@/lib/expenses";
import { formatEuro } from "@/lib/format";
import { removeExpense } from "./actions";

export default async function SpesePage({ searchParams }: { searchParams: Promise<{ f?: string; m?: string }> }) {
  await connection();
  const { f, m } = await searchParams;
  const month = m && /^\d{4}-\d{2}$/.test(m) ? m : currentMonth();
  const filter = f === "azienda" || f === "personale" ? f : undefined;
  const db = await getDb();
  const { data } = db ? await db.from("expenses").select("*").order("description") : { data: [] };
  const all = (data ?? []).map(toExpense);
  const list = all.filter((e) => occurrencesInMonth(e, month).length > 0 && (!filter || e.label === filter));
  const href = (nf?: string) => `/spese?m=${month}${nf ? `&f=${nf}` : ""}`;

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Spese</h1>
        <Link href="/spese/nuova" className="flex min-h-11 items-center rounded-full bg-brand px-4 text-sm font-semibold">+ Nuova</Link>
      </div>
      <form className="mb-4"><input type="month" name="m" defaultValue={month} className="h-12 w-full rounded-2xl border border-line bg-surface px-4" />{filter && <input type="hidden" name="f" value={filter} />}</form>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {([["Azienda", expensesTotal(all, month, "azienda")], ["Personale", expensesTotal(all, month, "personale")], ["Totale", expensesTotal(all, month)]] as const).map(([l, v]) => (
          <Card key={l} className="p-3"><p className="text-xs text-muted">{l}</p><p className="num text-base font-bold">{formatEuro(v)}</p></Card>
        ))}
      </div>
      <div className="mb-4 flex gap-2">
        {([[undefined, "Tutte"], ["azienda", "Azienda"], ["personale", "Personale"]] as const).map(([k, l]) => (
          <Link key={l} href={href(k)} className={`flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${filter === k ? "bg-brand" : "border border-line text-muted"}`}>{l}</Link>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState title="Nessuna spesa in questo mese" text="Aggiungi una spesa una volta sola: si ripete da sola." />
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((e) => (
            <li key={e.id}>
              <Card className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{e.description}</p>
                  <p className="text-sm text-muted">{e.label} · {e.recurrence.replace("_", " ")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <p className="num font-bold text-negative">{formatEuro(e.amount)}</p>
                  <form action={removeExpense.bind(null, e.id)}><button aria-label="Elimina spesa" className="min-h-11 min-w-11 rounded-full border border-line text-muted">✕</button></form>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
