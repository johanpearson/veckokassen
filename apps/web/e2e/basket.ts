import { expect, type Page } from "@playwright/test";

/** I korgen is folded until somebody opens it. */
export const basketSummary = (page: Page) => page.getByRole("region", { name: "I korgen" }).locator("summary");
/** Waits for the first ware to get there. Stays open. */
export async function openBasket(page: Page) {
  await basketSummary(page).click();
  await expect(page.getByRole("region", { name: "I korgen" }).getByRole("checkbox").first()).toBeVisible();
}
