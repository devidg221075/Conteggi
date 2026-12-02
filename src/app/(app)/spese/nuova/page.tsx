import { connection } from "next/server";
import { today } from "@/lib/db";
import { addExpense } from "../actions";

const field = "h-12 rounded-2xl border border-line bg-surface px-4";

export default async function NuovaSpesa() {
  await connection(); // pagina dinamica: usa la data di oggi
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Nuova spesa</h1>
      <form action={addExpense} className="flex flex-col gap-3">
        <input name="description" required placeholder="Descrizione (es. Adobe, mutuo, INPS)" className={field} />
        <input name="amount" required inputMode="decimal" placeholder="Importo €" className={field} />
        <select name="label" defaultValue="azienda" className={field}>
          <option value="azienda">Azienda</option>
          <option value="personale">Personale</option>
        </select>
        <select name="recurrence" defaultValue="mensile" className={field}>
          <option value="mensile">Ogni mese</option>
          <option value="annuale">Ogni anno</option>
          <option value="una_tantum">Una tantum</option>
        </select>
        <input name="category" placeholder="Categoria (facoltativa)" className={field} />
        <label className="text-sm text-muted">Data di inizio / scadenza<input name="start" required type="date" defaultValue={today()} className={`${field} mt-1 w-full`} /></label>
        <label className="text-sm text-muted">Fine (facoltativa)<input name="end" type="date" className={`${field} mt-1 w-full`} /></label>
        <button className="h-12 rounded-full bg-brand font-semibold">Salva spesa</button>
      </form>
    </>
  );
}
