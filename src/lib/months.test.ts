import { describe, it, expect } from "vitest";
import { monthRange } from "./months";

describe("monthRange", () => {
  it("restituisce primo giorno del mese e del mese dopo (mai il 31 di mesi corti)", () => {
    expect(monthRange("2026-11")).toEqual({ from: "2026-11-01", to: "2026-12-01" });
    expect(monthRange("2026-02")).toEqual({ from: "2026-02-01", to: "2026-03-01" });
    expect(monthRange("2026-12")).toEqual({ from: "2026-12-01", to: "2027-01-01" });
  });
});
