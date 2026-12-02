import { test, expect } from "@playwright/test";

const PAGES = ["/", "/clienti", "/spese", "/spese/nuova", "/previsione", "/import", "/login"];
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];

for (const scheme of ["light", "dark"] as const) {
  for (const vp of VIEWPORTS) {
    test(`senza scroll orizzontale e con titolo — ${vp.width}px ${scheme}`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme, hasTouch: vp.width < 600 });
      const page = await ctx.newPage();
      for (const path of PAGES) {
        await page.goto(path);
        await expect(page.locator("h1").first()).toBeVisible();
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(sw, `${path} @${vp.width}`).toBeLessThanOrEqual(vp.width);
      }
      await ctx.close();
    });
  }
}

test("a desktop la barra laterale sostituisce quella in basso", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Laterale" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Principale" })).toBeHidden();
  await ctx.close();
});

test("le pagine vuote mostrano uno stato vuoto curato", async ({ page }) => {
  await page.goto("/previsione");
  await expect(page.getByText("Niente da prevedere")).toBeVisible();
});
