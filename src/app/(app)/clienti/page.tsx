import { connection } from "next/server";
import Link from "next/link";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { getDb, toClient, toIncome } from "@/lib/db";
import { formatEuro } from "@/lib/format";
import { totalsByStatus } from "@/lib/income";
import { addClient } from "./actions";

export default async function ClientiPage() {
  await connection();
  const db = await getDb();
  const [{ data: cs }, { data: is }] = db
    ? await Promise.all([db.from("clients").select("*").order("name"), db.from("income_items").select("*")])
    : [{ data: [] }, { data: [] }];
  const clients = (cs ?? []).map(toClient);
  const items = (is ?? []).map(toIncome);

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Clienti</h1>
      {!db && <p className="mb-4 rounded-xl bg-warning/15 p-3 text-sm text-warning">Database non ancora collegato.</p>}
      {clients.length === 0 ? (
        <EmptyState title="Nessun cliente" text="Aggiungine uno qui sotto." />
      ) : (
        <ul className="flex flex-col gap-3">
          {clients.map((c) => {
            const t = totalsByStatus(items.filter((i) => i.clientId === c.id));
            const due = t.da_fatturare + t.fatturato;
            return (
              <li key={c.id}>
                <Link href={`/clienti/${c.id}`} className="block min-h-14">
                  <Card className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{c.name}</span>
                    <span className="num text-right text-sm">
                      <span className="block text-muted">Da incassare</span>
                      <span className={`font-semibold ${due > 0 ? "text-warning" : "text-positive"}`}>{formatEuro(due)}</span>
                    </span>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <form action={addClient} className="mt-6 flex flex-col gap-3">
        <h2 className="font-semibold">Nuovo cliente</h2>
        <input name="name" required placeholder="Nome cliente" className="h-12 rounded-2xl border border-line bg-surface px-4" />
        <input name="rate" inputMode="decimal" placeholder="Tariffa oraria (es. 35)" className="h-12 rounded-2xl border border-line bg-surface px-4" />
        <button className="h-12 rounded-full bg-brand font-semibold text-white">Aggiungi cliente</button>
      </form>
      <Link href="/import" className="mt-6 flex min-h-12 items-center justify-center rounded-full border border-line text-sm font-semibold text-muted">Importa dal vecchio foglio</Link>
    </>
  );
}
