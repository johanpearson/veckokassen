import { expect, type Page } from "@playwright/test";
import { title } from "./open-list";

/** Something to press, or one of a few to choose. */
export const option = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true }).or(page.getByRole("radio", { name, exact: true }));
/** On Planera, where the choices are only in short until then. */
export const openChoices = (page: Page) => option(page, "Ändra för veckan").click();
/** Planera, for this week or the next. */
export async function expectPlan(page: Page, week: "Den här veckan" | "Nästa vecka") {
  await expect(title(page)).toHaveText("Planera veckan");
  await expect(option(page, week)).toBeChecked();
}
