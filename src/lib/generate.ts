import { getDb, currentMonth, toIncome, toRetainer } from "@/lib/db";
import { missingRetainerItems } from "@/lib/retainers";

/** Crea le voci di canone mancanti fino al mese corrente. Idempotente (indice unico retainer+mese). */
export async function ensureRetainerItems(): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const [{ data: rs }, { data: is }] = await Promise.all([
    db.from("retainers").select("*"),
    db.from("income_items").select("*").not("retainer_id", "is", null),
  ]);
  const existing = (is ?? []).map(toIncome);
  const rows = (rs ?? []).map(toRetainer).flatMap((r) => missingRetainerItems(r, existing, currentMonth()));
  if (rows.length === 0) return;
  await db.from("income_items").insert(
    rows.map((i) => ({
      client_id: i.clientId, retainer_id: i.retainerId, kind: i.kind, description: i.description,
      month: i.month, amount: i.amount, status: i.status,
    })),
  ); // un eventuale conflitto concorrente viene respinto dall'indice unico
}
