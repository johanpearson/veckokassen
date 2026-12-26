import { type Browser, expect, type Page } from "@playwright/test";
import { type Account, signIn } from "./accounts";

/** Week 53. In the past, or the app would think that the session has expired. */
export const newYearsDay = new Date(2021, 0, 1, 12);
export const goTo = (page: Page, link: string) => page.getByRole("link", { name: link }).click();
export const openList = async (page: Page, account: Account, shown = "Inköpslista") => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await goTo(page, "Till inköpslistan");
  await expect(title(page)).toHaveText(shown);
};
export const openListOnAnotherPhone = async (browser: Browser, account: Account, shown?: string) => {
  const page = await browser.newPage();
  await page.clock.setFixedTime(newYearsDay);
  await openList(page, account, shown);
  return page;
};
export const title = (page: Page) => page.getByRole("heading", { level: 1 });
