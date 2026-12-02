import { connection } from "next/server";
import Link from "next/link";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { currentMonth, getDb, toExpense, toRetainer } from "@/lib/db";
import { formatEuro } from "@/lib/format";
import { forecast } from "@/lib/summary";

export default async function Previsione({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  await connection();
  const { n } = await searchParams;
  const months = n === "12" ? 12 : 6;
  const db = await getDb();
  const [{ data: rs }, { data: es }] = db
    ? await Promise.all([db.from("retainers").select("*"), db.from("expenses").select("*")])
    : [{ data: [] }, { data: [] }];
  const rows = forecast((rs ?? []).map(toRetainer), (es ?? []).map(toExpense), currentMonth(), months);
  const max = Math.max(1, ...rows.flatMap((r) => [r.entrate, r.uscite]));
  const empty = rows.every((r) => r.entrate === 0 && r.uscite === 0);

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Previsione</h1>
      <p className="mb-4 text-sm text-muted">Canoni attivi e spese ricorrenti nei prossimi mesi. I progetti a corpo e le ore non sono previsti.</p>
      <div className="mb-4 flex gap-2">
        {[6, 12].map((k) => (
          <Link key={k} href={`/previsione?n=${k}`} className={`flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${months === k ? "bg-brand" : "border border-line text-muted"}`}>{k} mesi</Link>
        ))}
      </div>
      {empty ? (
        <EmptyState title="Niente da prevedere" text="Aggiungi un canone o una spesa ricorrente." />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.month}>
              <Card className="flex flex-col gap-2">
                <div className="flex items-center justify-between"><p className="font-semibold">{r.month}</p><p className={`num font-bold ${r.saldo >= 0 ? "text-positive" : "text-negative"}`}>{formatEuro(r.saldo)}</p></div>
                <div className="flex flex-col gap-1" aria-hidden>
                  <div className="h-2 rounded-full bg-positive" style={{ width: `${(r.entrate / max) * 100}%` }} />
                  <div className="h-2 rounded-full bg-negative" style={{ width: `${(r.uscite / max) * 100}%` }} />
                </div>
                <p className="num text-xs text-muted">Entrate {formatEuro(r.entrate)} · Uscite {formatEuro(r.uscite)}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
