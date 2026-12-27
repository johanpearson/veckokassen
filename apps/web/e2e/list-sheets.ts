import type { Page } from "@playwright/test";

/** What comes up from the bottom. */
export const sheet = (page: Page, name: string | RegExp = /./) => page.getByRole("dialog", { name, exact: true });

/** The comparison and everything else about the sum. */
export async function openSum(page: Page) {
  await page.getByRole("banner").getByRole("button").click();
  return sheet(page);
}

/** Opens what can be done with a ware. */
export async function openMenu(page: Page, ware: string) {
  await page.getByRole("button", { name: new RegExp(`^Mer om ${ware}`, "iu") }).click();
  return sheet(page);
}
export const haveIt = async (page: Page, ware: string) => (await openMenu(page, ware)).getByRole("button", { name: /^Har hemma/ });

export async function openWeeks(page: Page) {
  await page.getByRole("button", { name: /^Vecka \d+$/ }).click();
  return sheet(page, "Recepten på listan");
}
export const goToRecipes = async (page: Page) => (await openWeeks(page)).getByRole("link", { name: "Välj recept" }).click();
