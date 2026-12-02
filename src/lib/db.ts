import { createClient } from "@/lib/supabase/server";
import type { IncomeItem } from "@/lib/income";

export type Client = { id: string; name: string; defaultRate: number | null; notes: string | null; active: boolean };

/** Restituisce il client Supabase, o null se l'app non è ancora configurata (nessuna chiave). */
export async function getDb() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  return createClient();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const toClient = (r: any): Client => ({ id: r.id, name: r.name, defaultRate: r.default_rate === null ? null : Number(r.default_rate), notes: r.notes, active: r.active });

export const toIncome = (r: any): IncomeItem => ({
  id: r.id, clientId: r.client_id, retainerId: r.retainer_id ?? null, kind: r.kind, description: r.description, month: r.month,
  hours: r.hours === null ? null : Number(r.hours), rate: r.rate === null ? null : Number(r.rate),
  amount: Number(r.amount), status: r.status, invoiceDate: r.invoice_date, paidDate: r.paid_date,
});

export function today(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date()); // YYYY-MM-DD
}
export const currentMonth = () => today().slice(0, 7);

import type { Retainer } from "@/lib/retainers";
export const toRetainer = (r: any): Retainer => ({ id: r.id, clientId: r.client_id, monthly: Number(r.monthly), start: r.start_date, end: r.end_date, description: r.description });

import type { Expense } from "@/lib/expenses";
export const toExpense = (r: any): Expense => ({
  id: r.id, description: r.description, amount: Number(r.amount), label: r.label, category: r.category,
  recurrence: r.recurrence, start: r.start_date, end: r.end_date,
});
