import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { QuickHoursSheet } from "@/components/QuickHoursSheet";
import { getDb, toClient } from "@/lib/db";
import { recentClients } from "@/lib/hours";

async function QuickHours() {
  const db = await getDb();
  if (!db) return <p className="text-muted">Database non ancora collegato.</p>;
  const [{ data: cs }, { data: es }] = await Promise.all([
    db.from("clients").select("*").eq("active", true).order("name"),
    db.from("time_entries").select("client_id, entry_date").order("entry_date", { ascending: false }).limit(60),
  ]);
  const clients = (cs ?? []).map(toClient);
  const recent = recentClients((es ?? []).map((e) => ({ clientId: e.client_id, date: e.entry_date })), 20);
  const rank = (id: string) => { const i = recent.indexOf(id); return i === -1 ? 999 : i; };
  const sorted = [...clients].sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
  return <QuickHoursSheet clients={sorted.map((c) => ({ id: c.id, name: c.name }))} />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <AppShell quickHours={<Suspense fallback={<p className="text-muted">Carico…</p>}><QuickHours /></Suspense>}>{children}</AppShell>
    </Suspense>
  );
}
