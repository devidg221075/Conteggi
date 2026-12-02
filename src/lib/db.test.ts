import { describe, it, expect } from "vitest";
import { must } from "./dbResult";

describe("must", () => {
  it("lancia se c'è un errore, così non si perde in silenzio", () => {
    expect(() => must({ error: { message: "boom" } })).toThrow("boom");
  });
  it("passa il risultato se non c'è errore", () => {
    const r = { error: null, data: 1 };
    expect(must(r)).toBe(r);
  });
});
