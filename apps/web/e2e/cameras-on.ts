import type { Page } from "@playwright/test";

/** Whether each camera that has been started is still on. */
export const camerasOn = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as { cameras: MediaStream[] }).cameras.map((each) => each.getTracks().some(({ readyState }) => readyState === "live")));
