"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { must } from "@/lib/dbResult";
import { parseNumber } from "@/lib/importMap";
import { getDb } from "@/lib/db";

export async function addExpense(fd: FormData) {
  const db = await getDb();
  const amount = parseNumber(String(fd.get("amount") ?? ""));
  const description = String(fd.get("description") ?? "").trim();
  const start = String(fd.get("start") ?? "");
  if (!db || !description || !start || amount === null) return;
  must(await db.from("expenses").insert({
    description, amount, start_date: start, end_date: String(fd.get("end") ?? "") || null,
    label: fd.get("label") === "personale" ? "personale" : "azienda",
    recurrence: ["mensile", "annuale", "una_tantum"].includes(String(fd.get("recurrence"))) ? String(fd.get("recurrence")) : "mensile",
    category: String(fd.get("category") ?? ""),
  }));
  revalidatePath("/spese");
  redirect("/spese");
}

export async function removeExpense(id: string) {
  const db = await getDb();
  if (!db) return;
  must(await db.from("expenses").delete().eq("id", id));
  revalidatePath("/spese");
}
