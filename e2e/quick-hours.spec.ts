import { test, expect } from "@playwright/test";

test("il FAB apre il foglio Ore rapide e si chiude", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Registra ore" }).click();
  const dialog = page.getByRole("dialog", { name: "Registra ore" });
  await expect(dialog).toBeVisible();
  // senza database collegato il foglio lo dice; con database mostra clienti e tasti ore
  await expect(dialog.getByText(/Database non ancora collegato|Aggiungi prima un cliente|Salva ore/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
