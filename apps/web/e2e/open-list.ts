import { type Browser, expect, type Page } from "@playwright/test";
import { type createAccountWithHousehold, signIn } from "./accounts";

type Account = Awaited<ReturnType<typeof createAccountWithHousehold>>;

/** Week 53. In the past, or the app would think that the session has expired. */
export const newYearsDay = new Date(2021, 0, 1, 12);
export const goTo = (page: Page, link: string) => page.getByRole("link", { name: link }).click();
export const openList = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await goTo(page, "Till inköpslistan");
  await expect(title(page)).toHaveText("Inköpslista");
};
export const openListOnAnotherPhone = async (browser: Browser, account: Account) => {
  const page = await browser.newPage();
  await page.clock.setFixedTime(newYearsDay);
  await openList(page, account);
  return page;
};
export const title = (page: Page) => page.getByRole("heading", { level: 1 });
