import { describe, it, expect } from "vitest";
import { occurrencesInMonth, expensesTotal, type Expense } from "./expenses";

const e = (o: Partial<Expense> = {}): Expense => ({
  id: "e1", description: "x", amount: 100, label: "azienda", category: "", recurrence: "mensile",
  start: "2026-01-15", end: null, ...o,
});

describe("occurrencesInMonth", () => {
  it("mensile: stesso giorno del mese", () => expect(occurrencesInMonth(e(), "2026-03")).toEqual(["2026-03-15"]));
  it("mensile al 31 si riduce all'ultimo giorno (febbraio)", () => {
    expect(occurrencesInMonth(e({ start: "2026-01-31" }), "2026-02")).toEqual(["2026-02-28"]);
    expect(occurrencesInMonth(e({ start: "2026-01-31" }), "2026-04")).toEqual(["2026-04-30"]);
  });
  it("annuale al 29 febbraio in anno non bisestile → 28 febbraio", () => {
    expect(occurrencesInMonth(e({ recurrence: "annuale", start: "2024-02-29" }), "2025-02")).toEqual(["2025-02-28"]);
    expect(occurrencesInMonth(e({ recurrence: "annuale", start: "2024-02-29" }), "2028-02")).toEqual(["2028-02-29"]);
  });
  it("annuale: solo nel mese di start", () => {
    expect(occurrencesInMonth(e({ recurrence: "annuale", start: "2024-05-10" }), "2026-06")).toEqual([]);
    expect(occurrencesInMonth(e({ recurrence: "annuale", start: "2024-05-10" }), "2026-05")).toEqual(["2026-05-10"]);
  });
  it("una_tantum solo nel suo mese", () => {
    expect(occurrencesInMonth(e({ recurrence: "una_tantum", start: "2026-03-05" }), "2026-03")).toEqual(["2026-03-05"]);
    expect(occurrencesInMonth(e({ recurrence: "una_tantum", start: "2026-03-05" }), "2026-04")).toEqual([]);
  });
  it("prima di start e dopo end → vuoto", () => {
    expect(occurrencesInMonth(e(), "2025-12")).toEqual([]);
    expect(occurrencesInMonth(e({ end: "2026-06-30" }), "2026-07")).toEqual([]);
    expect(occurrencesInMonth(e({ end: "2026-06-10" }), "2026-06")).toEqual([]); // il 15 è dopo la fine
  });
});

describe("expensesTotal", () => {
  const list = [e({ amount: 100 }), e({ id: "e2", amount: 50, label: "personale" }), e({ id: "e3", amount: 20, recurrence: "una_tantum", start: "2026-04-01" })];
  it("somma tutte", () => expect(expensesTotal(list, "2026-03")).toBe(150));
  it("filtra per etichetta", () => {
    expect(expensesTotal(list, "2026-03", "azienda")).toBe(100);
    expect(expensesTotal(list, "2026-03", "personale")).toBe(50);
  });
  it("mese senza spese → 0", () => expect(expensesTotal([], "2026-03")).toBe(0));
});
