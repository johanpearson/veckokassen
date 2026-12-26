import type { Page } from "@playwright/test";

/** For a screenshot of a screen with tabs. With fullPage they cover the content at the place where the page happens to be scrolled. */
export async function showWholePage(page: Page) {
  const { width, height } = page.viewportSize() ?? { width: 390, height: 844 };
  await page.setViewportSize({ width, height: Math.max(height, await page.evaluate(() => document.documentElement.scrollHeight)) });
}
