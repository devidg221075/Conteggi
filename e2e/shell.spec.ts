import { test, expect } from "@playwright/test";

test("mobile shell: bottom nav, FAB, no horizontal scroll, 44px targets", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Principale" });
  await expect(nav.getByRole("link")).toHaveCount(4);
  for (const name of ["Home", "Clienti", "Spese", "Previsione"]) {
    await expect(nav.getByRole("link", { name })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "Registra ore" })).toBeVisible();

  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(390);

  for (const el of await page.locator("a, button:not(#next-logo)").all()) {
    if (!(await el.isVisible())) continue;
    const box = await el.boundingBox();
    expect(box!.height, await el.evaluate((e) => e.outerHTML.slice(0, 120))).toBeGreaterThanOrEqual(44);
  }
});
