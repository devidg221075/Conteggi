import { connection } from "next/server";
import { currentMonth, getDb, toClient, today } from "@/lib/db";
import { ImportReview } from "./review";

export default async function ImportPage() {
  await connection();
  const db = await getDb();
  const { data } = db ? await db.from("clients").select("*").order("name") : { data: [] };
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold tracking-tight">Importa dal foglio</h1>
      <p className="mb-4 text-sm text-muted">Esporta il foglio con <code>scripts/export_numbers.py</code>, poi scegli il file qui. Nulla viene salvato finché non premi «Importa selezionate». Le voci «Manutenzione dal…» vengono importate come voci singole: per i mesi futuri crea poi il canone dalla scheda cliente (senza reimportare quei mesi).</p>
      <ImportReview clients={(data ?? []).map(toClient).map((c) => c.name)} month={currentMonth()} todayStr={today()} />
    </>
  );
}
