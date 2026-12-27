import type { Page } from "@playwright/test";

export const scanButton = (page: Page) => page.getByRole("button", { name: "Skanna streckkod" });
/** undefined takes the ware away from the camera. */
export const show = (page: Page, code = "") => page.evaluate((shownCode) => void Object.assign(globalThis, { shownCode }), code);
export async function scan(page: Page, code: string) {
  await show(page, code);
  await scanButton(page).click();
}
