import { expect, type Page } from "@playwright/test";
import { title } from "./open-list";

/** For someone who has just been invited to a household that somebody else has started. */
export async function skipWelcome(page: Page) {
  await expect(title(page)).toContainText("Välkommen till");
  await page.getByRole("button", { name: "Hoppa över" }).click();
}
