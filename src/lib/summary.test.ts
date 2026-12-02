import { describe, it, expect } from "vitest";
import { monthSummary, forecast } from "./summary";
import type { IncomeItem } from "./income";
import type { Expense } from "./expenses";
import type { Retainer } from "./retainers";

const inc = (o: Partial<IncomeItem>): IncomeItem => ({
  id: "i", clientId: "c", kind: "progetto", description: "", month: "2026-12",
  hours: null, rate: null, amount: 0, status: "da_fatturare", invoiceDate: null, paidDate: null, ...o,
});
const exp = (o: Partial<Expense>): Expense => ({
  id: "e", description: "", amount: 0, label: "azienda", category: "", recurrence: "mensile", start: "2026-01-10", end: null, ...o,
});

describe("monthSummary", () => {
  it("mese vuoto: tutto a 0", () => {
    expect(monthSummary([], [], "2026-12")).toEqual({ incassato: 0, fatturato: 0, daFatturare: 0, usciteAzienda: 0, uscitePersonali: 0, margine: 0, incassoMinimo: 0 });
  });
  it("somma per stato, uscite e margine", () => {
    const s = monthSummary(
      [inc({ amount: 300, status: "incassato" }), inc({ amount: 100, status: "fatturato" }), inc({ amount: 50, status: "da_fatturare" }), inc({ amount: 999, month: "2026-11", status: "incassato" })],
      [exp({ amount: 200 }), exp({ amount: 100, label: "personale" })],
      "2026-12",
    );
    expect(s).toEqual({ incassato: 300, fatturato: 100, daFatturare: 50, usciteAzienda: 200, uscitePersonali: 100, margine: 150, incassoMinimo: 300 });
  });
  it("margine = entrate totali del mese − uscite", () => {
    expect(monthSummary([inc({ amount: 100, status: "incassato" })], [exp({ amount: 250 })], "2026-12").margine).toBe(-150);
  });
});

describe("forecast", () => {
  const ret: Retainer = { id: "r", clientId: "c", monthly: 300, start: "2026-07-01", end: null, description: "" };
  it("6 mesi: canone 300, spesa 200 → saldo 100 ogni mese", () => {
    const f = forecast([ret], [exp({ amount: 200 })], "2026-12", 6);
    expect(f).toHaveLength(6);
    expect(f.map((m) => m.month)).toEqual(["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"]);
    expect(f.every((m) => m.entrate === 300 && m.uscite === 200 && m.saldo === 100)).toBe(true);
  });
  it("senza dati: zeri", () => {
    expect(forecast([], [], "2026-12", 2)).toEqual([
      { month: "2026-12", entrate: 0, uscite: 0, saldo: 0 }, { month: "2027-01", entrate: 0, uscite: 0, saldo: 0 },
    ]);
  });
});

import { projectedTotal } from "./summary";

describe("projectedTotal", () => {
  it("saldo + da incassare (fatturato e da fatturare, di tutti i mesi) − uscite del mese", () => {
    const t = projectedTotal(
      3017,
      [inc({ amount: 500, status: "fatturato", month: "2026-11" }), inc({ amount: 300, status: "da_fatturare", month: "2026-12" }), inc({ amount: 999, status: "incassato" })],
      [exp({ amount: 200 }), exp({ amount: 100, label: "personale" })],
      "2026-12",
    );
    expect(t).toEqual({ saldo: 3017, daIncassare: 800, uscite: 300, totale: 3517 });
  });
  it("senza saldo né voci: tutto 0", () => {
    expect(projectedTotal(0, [], [], "2026-12")).toEqual({ saldo: 0, daIncassare: 0, uscite: 0, totale: 0 });
  });
  it("totale può essere negativo", () => {
    expect(projectedTotal(100, [], [exp({ amount: 250 })], "2026-12").totale).toBe(-150);
  });
});
