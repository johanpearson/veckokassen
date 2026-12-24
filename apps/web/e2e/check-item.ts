import { expect, type Page } from "@playwright/test";

export const box = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });
/** The change shows before it is saved, so wait for the database too. */
export const pressAndSave = async (page: Page, name: string) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rest/v1/checked_items") && ["POST", "DELETE"].includes(response.request().method()));
  await box(page, name).click();
  expect((await saved).ok()).toBe(true);
};
