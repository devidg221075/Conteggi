import { describe, it, expect } from "vitest";
import { formatEuro, formatHours } from "./format";

const nbsp = (s: string) => s.replace(/ /g, " ");

describe("format", () => {
  it("formats euro in italian", () => {
    expect(nbsp(formatEuro(1234.5))).toBe("1.234,50 €");
    expect(nbsp(formatEuro(0))).toBe("0,00 €");
  });
  it("formats hours", () => {
    expect(formatHours(0.75)).toBe("0,75 h");
  });
});
