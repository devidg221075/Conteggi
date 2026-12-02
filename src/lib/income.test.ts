import { describe, it, expect } from "vitest";
import { computeAmount, totalsByStatus, type IncomeItem } from "./income";

const item = (o: Partial<IncomeItem>): IncomeItem => ({
  id: "1", clientId: "c", kind: "progetto", description: "", month: "2026-12",
  hours: null, rate: null, amount: 0, status: "da_fatturare", invoiceDate: null, paidDate: null, ...o,
});

describe("computeAmount", () => {
  it("ore = ore x tariffa", () => expect(computeAmount("ore", 3.5, 35, null)).toBe(122.5));
  it("progetto = importo fisso", () => expect(computeAmount("progetto", null, null, 1200)).toBe(1200));
  it("canone = importo fisso", () => expect(computeAmount("canone", 0.75, 35, 300)).toBe(300));
});

describe("totalsByStatus", () => {
  it("somma per stato e dà 0 per stati assenti", () => {
    const t = totalsByStatus([item({ amount: 100, status: "incassato" }), item({ amount: 50, status: "incassato" }), item({ amount: 20, status: "fatturato" })]);
    expect(t).toEqual({ da_fatturare: 0, fatturato: 20, incassato: 150 });
  });
});
