import { expect, type Locator, type Page } from "@playwright/test";

/** By name and amount. The price is not needed, so that it can be put right without changing the tests, nor that the recipe has no amount. */
export const box = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}(?: ca \\d.*| Receptet anger ingen mängd\\.)?$`, "u") });
/** The change shows before it is saved, so wait for the database too. */
export const clickAndSave = async (page: Page, target: Locator) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rest/v1/checked_items") && ["POST", "DELETE"].includes(response.request().method()));
  await target.click();
  expect((await saved).ok()).toBe(true);
};
export const pressAndSave = (page: Page, name: string) => clickAndSave(page, box(page, name));
