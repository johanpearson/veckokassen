import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("tallrikar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tallrikar");
});

test("BR-13-A de tio tallrikarna ser ut som senast godkända skärmbild", async ({ page }) => {
  await expect(page).toHaveScreenshot("plates.png", { fullPage: true });
});

test("BR-13-A varje tallrik visas i 44 och 370 px", async ({ page }) => {
  const widths = await page.locator("svg").evaluateAll((plates) => plates.map((plate) => plate.getBoundingClientRect().width));
  expect(widths.filter((width) => width === 44)).toHaveLength(11);
  expect(widths.filter((width) => width === 370)).toHaveLength(11);
});

test("BR-13-A tallrikarna är dekor för skärmläsare", async ({ page }) => {
  await expect(page.getByRole("listitem").first()).toMatchAriaSnapshot(`
    - listitem:
      - /children: equal
      - heading "Ugnslax med dill och potatis" [level=2]
  `);
});

test("BR-13-B testsidan har inga axe-fel", async ({ page }) => {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("BR-13-A testsidan håller i 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
