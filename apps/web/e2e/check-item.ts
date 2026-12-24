import { expect, type Page } from "@playwright/test";

/** By name and amount. The price is not needed, so that it can be put right without changing the tests. */
export const box = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}(?: ca \\d.*)?$`, "u") });
/** The change shows before it is saved, so wait for the database too. */
export const pressAndSave = async (page: Page, name: string) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rest/v1/checked_items") && ["POST", "DELETE"].includes(response.request().method()));
  await box(page, name).click();
  expect((await saved).ok()).toBe(true);
};
