"use server";
import { revalidatePath } from "next/cache";
import { getDb, today } from "@/lib/db";
import { must } from "@/lib/dbResult";
import { parseNumber } from "@/lib/importMap";
import { computeAmount, type IncomeKind, type IncomeStatus } from "@/lib/income";

const num = (v: FormDataEntryValue | null) => parseNumber(v === null ? null : String(v));

export async function addClient(fd: FormData) {
  const db = await getDb();
  const name = String(fd.get("name") ?? "").trim();
  if (!db || !name) return;
  must(await db.from("clients").insert({ name, default_rate: num(fd.get("rate")) }));
  revalidatePath("/clienti");
}

export async function addIncome(clientId: string, fd: FormData) {
  const db = await getDb();
  if (!db) return;
  const kind = String(fd.get("kind")) as IncomeKind;
  const hours = num(fd.get("hours"));
  const rate = num(fd.get("rate"));
  const fixed = num(fd.get("amount"));
  const month = String(fd.get("month") ?? "");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Mese non valido");
  if (kind !== "ore" && fixed === null) throw new Error("Importo mancante");
  const amount = computeAmount(kind, hours, rate, fixed);
  must(await db.from("income_items").insert({
    client_id: clientId, kind, description: String(fd.get("description") ?? ""),
    month, hours, rate, amount,
  }));
  revalidatePath(`/clienti/${clientId}`);
}

export async function setStatus(id: string, clientId: string, status: IncomeStatus) {
  const db = await getDb();
  if (!db) return;
  const patch =
    status === "da_fatturare" ? { status, invoice_date: null, paid_date: null }
    : status === "fatturato" ? { status, invoice_date: today(), paid_date: null }
    : { status, paid_date: today() };
  must(await db.from("income_items").update(patch).eq("id", id));
  revalidatePath(`/clienti/${clientId}`);
  revalidatePath("/clienti");
}

export async function removeIncome(id: string, clientId: string) {
  const db = await getDb();
  if (!db) return;
  must(await db.from("income_items").delete().eq("id", id));
  revalidatePath(`/clienti/${clientId}`);
}


export async function addRetainer(clientId: string, fd: FormData) {
  const db = await getDb();
  const monthly = num(fd.get("monthly"));
  const start = String(fd.get("start") ?? "");
  if (!db || monthly === null || !start) return;
  const end = String(fd.get("end") ?? "") || null;
  must(await db.from("retainers").insert({
    client_id: clientId, monthly, start_date: start, end_date: end,
    description: String(fd.get("description") ?? "") || "Manutenzione",
  }));
  revalidatePath(`/clienti/${clientId}`);
}

export async function endRetainer(id: string, clientId: string) {
  const db = await getDb();
  if (!db) return;
  must(await db.from("retainers").update({ end_date: today() }).eq("id", id));
  revalidatePath(`/clienti/${clientId}`);
}
