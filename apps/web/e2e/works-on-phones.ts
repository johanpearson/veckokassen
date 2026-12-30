import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** A color on its way to another can have too little contrast for a moment, and a button in a moving sheet is measured as 43.99997 px instead of 44. */
export const expectStill = (page: Page) => expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);

export async function expectNoAxeErrors(page: Page) {
  await expectStill(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

/** Without axe errors, in 360 and 375 px without scrolling sideways, and with everything big enough to press. */
export async function expectToWorkOnPhones(page: Page) {
  await expectNoAxeErrors(page);
  // The narrowest last, for the rest.
  for (const width of [375, 360]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  for (const target of await page.locator(".segmented label:visible, button:visible, a:visible, select:visible, summary:visible").all()) {
    const box = await target.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  }
}
