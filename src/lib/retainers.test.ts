import { describe, it, expect } from "vitest";
import { monthsInRange, missingRetainerItems, projectRetainer, type Retainer } from "./retainers";

const r = (o: Partial<Retainer> = {}): Retainer => ({
  id: "r1", clientId: "c1", monthly: 300, start: "2026-07-01", end: null, description: "Manutenzione", ...o,
});

describe("monthsInRange", () => {
  it("elenca i mesi da start a upTo", () => {
    expect(monthsInRange("2026-07-01", null, "2026-09")).toEqual(["2026-07", "2026-08", "2026-09"]);
  });
  it("start a metà mese conta quel mese", () => {
    expect(monthsInRange("2026-07-15", null, "2026-08")).toEqual(["2026-07", "2026-08"]);
  });
  it("end prima di start dà vuoto", () => {
    expect(monthsInRange("2026-07-15", "2026-07-01", "2026-12")).toEqual([]);
    expect(monthsInRange("2026-07-15", "2026-05-01", "2026-12")).toEqual([]);
  });
  it("end limita l'intervallo", () => {
    expect(monthsInRange("2026-07-01", "2026-08-31", "2026-12")).toEqual(["2026-07", "2026-08"]);
  });
  it("upTo prima di start dà vuoto", () => {
    expect(monthsInRange("2026-07-01", null, "2026-06")).toEqual([]);
  });
  it("attraversa l'anno", () => {
    expect(monthsInRange("2026-11-01", null, "2027-02")).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
});

describe("missingRetainerItems", () => {
  it("genera una voce da_fatturare per mese mancante, con importo del canone", () => {
    const items = missingRetainerItems(r(), [], "2026-08");
    expect(items.map((i) => i.month)).toEqual(["2026-07", "2026-08"]);
    expect(items.every((i) => i.kind === "canone" && i.amount === 300 && i.status === "da_fatturare" && i.retainerId === "r1")).toBe(true);
  });
  it("è idempotente: seconda chiamata con le voci già generate dà []", () => {
    const first = missingRetainerItems(r(), [], "2026-09");
    expect(missingRetainerItems(r(), first, "2026-09")).toEqual([]);
  });
  it("genera solo i mesi mancanti", () => {
    const first = missingRetainerItems(r(), [], "2026-07");
    expect(missingRetainerItems(r(), first, "2026-09").map((i) => i.month)).toEqual(["2026-08", "2026-09"]);
  });
});

describe("projectRetainer", () => {
  it("proietta N mesi da from", () => {
    expect(projectRetainer(r(), "2026-12", 3)).toEqual([
      { month: "2026-12", amount: 300 }, { month: "2027-01", amount: 300 }, { month: "2027-02", amount: 300 },
    ]);
  });
  it("esclude i mesi dopo end e prima di start", () => {
    expect(projectRetainer(r({ end: "2027-01-31" }), "2026-12", 4).map((p) => p.month)).toEqual(["2026-12", "2027-01"]);
    expect(projectRetainer(r({ start: "2027-01-01" }), "2026-11", 3).map((p) => p.month)).toEqual(["2027-01"]);
  });
});
