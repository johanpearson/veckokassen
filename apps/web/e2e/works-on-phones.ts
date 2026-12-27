import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Without axe errors, in 360 px without scrolling sideways, and with everything big enough to press. */
export async function expectToWorkOnPhones(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, a:visible, select:visible, summary:visible").all()) {
    const box = await target.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  }
}
