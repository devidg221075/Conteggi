"use server";
import { revalidatePath } from "next/cache";
import { getDb, today } from "@/lib/db";

export async function logHours(clientId: string, hours: number, note: string): Promise<{ ok: boolean }> {
  const db = await getDb();
  if (!db || !clientId || !(hours > 0) || hours > 24) return { ok: false };
  const { error } = await db.from("time_entries").insert({ client_id: clientId, hours, note: note || null, entry_date: today() });
  revalidatePath("/", "layout");
  return { ok: !error };
}
