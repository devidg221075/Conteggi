import { describe, it, expect } from "vitest";
import { effectiveHourly, recentClients } from "./hours";

describe("effectiveHourly", () => {
  it("canone / ore", () => expect(effectiveHourly(300, 0.75)).toBe(400));
  it("zero ore → null (mai Infinity/NaN)", () => {
    expect(effectiveHourly(300, 0)).toBeNull();
    expect(effectiveHourly(300, -1)).toBeNull();
    expect(effectiveHourly(0, 0)).toBeNull();
  });
});

describe("recentClients", () => {
  it("ordina per data più recente, senza duplicati, con limite", () => {
    const entries = [
      { clientId: "a", date: "2026-11-01" }, { clientId: "b", date: "2026-11-20" },
      { clientId: "a", date: "2026-11-25" }, { clientId: "c", date: "2026-10-01" },
    ];
    expect(recentClients(entries, 5)).toEqual(["a", "b", "c"]);
    expect(recentClients(entries, 2)).toEqual(["a", "b"]);
  });
  it("vuoto → []", () => expect(recentClients([], 3)).toEqual([]));
});
