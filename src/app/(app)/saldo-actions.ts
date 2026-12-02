"use server";
import { revalidatePath } from "next/cache";
import { getDb, today } from "@/lib/db";
import { must } from "@/lib/dbResult";
import { parseNumber } from "@/lib/importMap";

export async function setBalance(fd: FormData) {
  const db = await getDb();
  const amount = parseNumber(String(fd.get("amount") ?? ""));
  if (!db || amount === null) return;
  const date = String(fd.get("date") ?? "") || today();
  must(await db.from("balances").insert({ amount, balance_date: date }));
  revalidatePath("/", "layout");
}
