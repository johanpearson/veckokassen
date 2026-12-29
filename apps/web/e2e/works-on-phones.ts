import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Without axe errors, in 360 and 375 px without scrolling sideways, and with everything big enough to press. */
export async function expectToWorkOnPhones(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // The narrowest last, for the rest.
  for (const width of [375, 360]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  for (const target of await page.locator("button:visible, a:visible, select:visible, summary:visible").all()) {
    const box = await target.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  }
}
