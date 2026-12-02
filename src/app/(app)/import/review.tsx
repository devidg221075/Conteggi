"use client";
import { useState, useTransition } from "react";
import { mapRows, type ImportRow } from "@/lib/importMap";
import { formatEuro } from "@/lib/format";
import { importSelected, type ExpensePayload, type IncomePayload } from "./actions";

type IncomeState = { row: ImportRow; on: boolean; client: string; kind: IncomePayload["kind"]; status: IncomePayload["status"] };
type ExpenseState = { row: ImportRow; on: boolean; label: ExpensePayload["label"]; recurrence: ExpensePayload["recurrence"] };

const sel = "h-11 rounded-xl border border-line bg-surface px-2 text-sm";

export function ImportReview({ clients, month, todayStr }: { clients: string[]; month: string; todayStr: string }) {
  const [incomes, setIncomes] = useState<IncomeState[]>([]);
  const [expenses, setExpenses] = useState<ExpenseState[]>([]);
  const [info, setInfo] = useState("");
  const [pending, start] = useTransition();

  async function onFile(f: File | undefined) {
    if (!f) return;
    try {
      const { incomes: inc, expenses: exp, ignored } = mapRows(JSON.parse(await f.text()));
      setIncomes(inc.map((row) => ({
        row, on: !!row.client, client: row.client ?? "",
        kind: /^manutenzione/i.test(row.description) ? "canone" : row.hours && row.rate ? "ore" : "progetto", status: "incassato",
      })));
      setExpenses(exp.map((row) => ({ row, on: false, label: "personale", recurrence: "mensile" })));
      setInfo(`${inc.length} entrate, ${exp.length} spese, ${ignored} righe ignorate (vuote o a zero).`);
    } catch { setInfo("File non valido: serve il JSON creato dallo script di esportazione."); }
  }

  function submit() {
    const inc = incomes.filter((i) => i.on).map<IncomePayload>((i) => ({
      client: i.client, description: i.row.description, kind: i.kind, month: i.row.month ?? month,
      hours: i.row.hours, rate: i.row.rate, amount: i.row.amount, status: i.status,
    }));
    const exp = expenses.filter((e) => e.on).map<ExpensePayload>((e) => ({ description: e.row.description, amount: e.row.amount, label: e.label, recurrence: e.recurrence, start: todayStr }));
    start(async () => {
      const r = await importSelected(inc, exp);
      setInfo(r.message);
      if (r.ok) { setIncomes([]); setExpenses([]); } // evita un secondo import dello stesso file
    });
  }

  const upI = (k: number, p: Partial<IncomeState>) => setIncomes((l) => l.map((x, i) => (i === k ? { ...x, ...p } : x)));
  const upE = (k: number, p: Partial<ExpenseState>) => setExpenses((l) => l.map((x, i) => (i === k ? { ...x, ...p } : x)));

  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-dashed border-line px-4 text-sm font-semibold">
        Scegli il file JSON esportato
        <input type="file" accept="application/json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>
      {info && <p className="text-sm text-muted" role="status">{info}</p>}

      {incomes.length > 0 && <h2 className="font-semibold">Entrate</h2>}
      <datalist id="clients-list">{clients.map((c) => <option key={c} value={c} />)}</datalist>
      {incomes.map((i, k) => (
        <div key={k} className={`rounded-2xl border p-3 ${i.on ? "border-accent" : "border-line"}`}>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={i.on} onChange={(e) => upI(k, { on: e.target.checked })} className="mt-1 h-6 w-6" />
            <span className="min-w-0 flex-1"><span className="block font-medium">{i.row.description}</span><span className="num text-sm text-muted">{formatEuro(i.row.amount)}{i.row.hours ? ` · ${i.row.hours} h` : ""}</span></span>
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input list="clients-list" placeholder="Cliente" value={i.client} onChange={(e) => upI(k, { client: e.target.value, on: e.target.value ? true : i.on })} className={`${sel} col-span-2`} />
            <select value={i.kind} onChange={(e) => upI(k, { kind: e.target.value as IncomeState["kind"] })} className={sel}><option value="ore">Ore</option><option value="progetto">Progetto</option><option value="canone">Canone</option></select>
            <select value={i.status} onChange={(e) => upI(k, { status: e.target.value as IncomeState["status"] })} className={sel}><option value="da_fatturare">Da fatturare</option><option value="fatturato">Fatturato</option><option value="incassato">Incassato</option></select>
          </div>
        </div>
      ))}

      {expenses.length > 0 && <h2 className="font-semibold">Uscite (da confermare una per una)</h2>}
      {expenses.map((e, k) => (
        <div key={k} className={`rounded-2xl border p-3 ${e.on ? "border-accent" : "border-line"}`}>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={e.on} onChange={(ev) => upE(k, { on: ev.target.checked })} className="mt-1 h-6 w-6" />
            <span className="flex-1"><span className="block font-medium">{e.row.description}</span><span className="num text-sm text-muted">{formatEuro(e.row.amount)}</span></span>
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <select value={e.label} onChange={(ev) => upE(k, { label: ev.target.value as ExpenseState["label"] })} className={sel}><option value="personale">Personale</option><option value="azienda">Azienda</option></select>
            <select value={e.recurrence} onChange={(ev) => upE(k, { recurrence: ev.target.value as ExpenseState["recurrence"] })} className={sel}><option value="mensile">Ogni mese</option><option value="annuale">Ogni anno</option><option value="una_tantum">Una tantum</option></select>
          </div>
        </div>
      ))}

      {(incomes.length > 0 || expenses.length > 0) && (
        <button onClick={submit} disabled={pending} className="h-12 rounded-full bg-brand font-semibold disabled:opacity-40">{pending ? "Importo…" : "Importa selezionate"}</button>
      )}
    </div>
  );
}
