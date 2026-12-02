"use client";
import { useState, useTransition } from "react";
import { parseNumber } from "@/lib/importMap";
import { logHours } from "@/app/(app)/ore-actions";
import { useSheetClose } from "./AppShell";

const QUICK = [0.5, 1, 2];

export function QuickHoursSheet({ clients }: { clients: { id: string; name: string }[] }) {
  const close = useSheetClose();
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [hours, setHours] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  const value = hours ?? (parseNumber(custom) ?? 0);

  function save() {
    start(async () => {
      const r = await logHours(clientId, value, note);
      if (r.ok) { setHours(null); setCustom(""); setNote(""); setError(false); close(); } else setError(true);
    });
  }

  if (clients.length === 0) return <p className="text-muted">Aggiungi prima un cliente dalla scheda Clienti.</p>;

  const chip = (on: boolean) => `flex min-h-12 items-center justify-center rounded-full px-4 text-sm font-semibold ${on ? "bg-brand" : "border border-line"}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Cliente">
        {clients.map((c) => (
          <button key={c.id} role="radio" aria-checked={c.id === clientId} onClick={() => setClientId(c.id)} className={`${chip(c.id === clientId)} shrink-0`}>{c.name}</button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Ore">
        {QUICK.map((q) => (
          <button key={q} role="radio" aria-checked={hours === q} onClick={() => { setHours(q); setCustom(""); }} className={chip(hours === q)}>{String(q).replace(".", ",")}</button>
        ))}
        <input aria-label="Altre ore" inputMode="decimal" placeholder="altro" value={custom} onChange={(e) => { setCustom(e.target.value); setHours(null); }} className="h-12 min-w-0 rounded-full border border-line bg-surface px-3 text-center" />
      </div>
      <input aria-label="Nota" placeholder="Nota (facoltativa)" value={note} onChange={(e) => setNote(e.target.value)} className="h-12 rounded-2xl border border-line bg-surface px-4" />
      {error && <p className="text-sm text-negative">Non sono riuscito a salvare. Riprova.</p>}
      <button disabled={pending || !(value > 0)} onClick={save} className="h-12 rounded-full bg-brand font-semibold disabled:opacity-40">{pending ? "Salvo…" : "Salva ore"}</button>
    </div>
  );
}
