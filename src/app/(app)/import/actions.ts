"use server";
import { revalidatePath } from "next/cache";
import { getDb, today } from "@/lib/db";

export type IncomePayload = { client: string; description: string; kind: "ore" | "progetto" | "canone"; month: string; hours: number | null; rate: number | null; amount: number; status: "da_fatturare" | "fatturato" | "incassato" };
export type ExpensePayload = { description: string; amount: number; label: "azienda" | "personale"; recurrence: "mensile" | "annuale" | "una_tantum"; start: string };

export async function importSelected(incomes: IncomePayload[], expenses: ExpensePayload[]): Promise<{ ok: boolean; message: string }> {
  const db = await getDb();
  if (!db) return { ok: false, message: "Database non collegato." };
  if (incomes.some((i) => !i.client.trim())) return { ok: false, message: "Assegna un cliente a tutte le entrate selezionate." };

  const names = [...new Set(incomes.map((i) => i.client.trim()))];
  const { data: existing } = await db.from("clients").select("id, name");
  const ids = new Map((existing ?? []).map((c) => [c.name.toLowerCase(), c.id as string]));
  const toCreate = names.filter((n) => !ids.has(n.toLowerCase()));
  if (toCreate.length) {
    const { data: created, error } = await db.from("clients").insert(toCreate.map((name) => ({ name }))).select("id, name");
    if (error) return { ok: false, message: "Errore nella creazione dei clienti." };
    created?.forEach((c) => ids.set(c.name.toLowerCase(), c.id));
  }
  if (incomes.length) {
    const { error } = await db.from("income_items").insert(incomes.map((i) => ({
      client_id: ids.get(i.client.trim().toLowerCase()), kind: i.kind, description: i.description, month: i.month,
      hours: i.hours, rate: i.rate, amount: i.amount, status: i.status,
      paid_date: i.status === "incassato" ? today() : null,
    })));
    if (error) return { ok: false, message: "Errore nel salvataggio delle entrate." };
  }
  if (expenses.length) {
    const { error } = await db.from("expenses").insert(expenses.map((e) => ({ description: e.description, amount: e.amount, label: e.label, recurrence: e.recurrence, start_date: e.start, category: "" })));
    if (error) return { ok: false, message: "Errore nel salvataggio delle spese." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: `Importate ${incomes.length} entrate e ${expenses.length} spese.` };
}
