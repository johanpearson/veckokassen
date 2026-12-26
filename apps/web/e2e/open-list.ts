import { type Browser, expect, type Page } from "@playwright/test";
import { type Account, signIn } from "./accounts";

/** In week 53, with the whole week left to plan. In the past, or the app would think that the session has expired. */
export const monday = new Date(2020, 11, 28, 12);
export const goTo = (page: Page, link: string) => page.getByRole("link", { name: link }).click();
export const openList = async (page: Page, account: Account, shown = "Inköpslista") => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await goTo(page, "Till inköpslistan");
  await expect(title(page)).toHaveText(shown);
};
export const openListOnAnotherPhone = async (browser: Browser, account: Account, shown?: string) => {
  const page = await browser.newPage();
  await page.clock.setFixedTime(monday);
  await openList(page, account, shown);
  return page;
};
export const title = (page: Page) => page.getByRole("heading", { level: 1 });
