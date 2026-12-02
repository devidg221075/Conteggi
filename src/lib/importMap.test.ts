import { describe, it, expect } from "vitest";
import { mapRows, parseNumber } from "./importMap";

const row = (...c: unknown[]) => [...c, ...Array(14 - c.length).fill(null)];

describe("parseNumber", () => {
  it("accetta virgola decimale e numeri", () => {
    expect(parseNumber("1,5")).toBe(1.5);
    expect(parseNumber(35)).toBe(35);
    expect(parseNumber(" 230,00€ ")).toBe(230);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber(null)).toBeNull();
    expect(parseNumber("abc")).toBeNull();
    expect(parseNumber("1.200")).toBe(1200);
    expect(parseNumber("1.234,50")).toBe(1234.5);
    expect(parseNumber("1.5")).toBe(1.5);
  });
});

describe("mapRows (righe reali del foglio)", () => {
  const header = row("Cliente", null, null, "Ore", "Descrizione", "DA AVERE");
  it("riga con cliente in maiuscolo nella colonna E", () => {
    const { incomes } = mapRows([header, row("Aggiornamento agricoltura 2026", null, 35, 2, "ARNOPLAST", 70)]);
    expect(incomes).toHaveLength(1);
    expect(incomes[0]).toMatchObject({ client: "ARNOPLAST", description: "Aggiornamento agricoltura 2026", rate: 35, hours: 2, amount: 70, month: null });
  });
  it("riga senza cliente: client null, descrizione conservata", () => {
    const { incomes } = mapRows([header, row("BLUFAST (modulo contatti)", null, 35, 1, null, 35)]);
    expect(incomes[0].client).toBeNull();
    expect(incomes[0].description).toBe("BLUFAST (modulo contatti)");
  });
  it("descrizione in minuscolo nella colonna E non è un cliente", () => {
    const { incomes } = mapRows([header, row("Nuovo sito", null, 20, 10, "Aggiornamento sito (20/11/24)", 300)]);
    expect(incomes[0].client).toBeNull();
    expect(incomes[0].description).toContain("Aggiornamento sito");
  });
  it("righe vuote o a importo 0 sono ignorate e contate", () => {
    const r = mapRows([header, row(), row(null, null, 35, 0, "ARNOPLAST", 0), row("Ok", null, 35, 1, "HIFLEX", 35)]);
    expect(r.incomes).toHaveLength(1);
    expect(r.ignored).toBe(2);
  });
  it("importo come stringa con virgola e data → mese", () => {
    const { incomes } = mapRows([header, row("Manutenzione dal 01/09/26", "2026-10-31T00:00:00", 300, "0,75", "HIFLEX", "225,00")]);
    expect(incomes[0]).toMatchObject({ hours: 0.75, amount: 225, month: "2026-10" });
  });
  it("sezione uscite: importo negativo → expenses; positivo → incomes senza cliente", () => {
    const rows = [header, row("Ok", null, 35, 1, "HIFLEX", 35), row(null, null, null, null, "Mutuo casa", null, null, null, null, null, -530), row(null, null, null, null, "BMW X3 13 del mese", -385, null, null, null, null, -385), row(null, null, null, null, "IDEALOGY", 950)];
    const r = mapRows(rows);
    expect(r.expenses.map((e) => [e.description, e.amount])).toEqual([["Mutuo casa", 530], ["BMW X3 13 del mese", 385]]);
    expect(r.incomes.some((i) => i.description === "IDEALOGY" && i.amount === 950 && i.client === null)).toBe(true);
  });
});
