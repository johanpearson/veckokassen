import { expect, type Page } from "@playwright/test";
import { title } from "./open-list";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** On Planera, where the choices are only in short until then. */
export const openChoices = (page: Page) => button(page, "Ändra för veckan").click();
/** Planera, for this week or the next. */
export async function expectPlan(page: Page, week: "Den här veckan" | "Nästa vecka") {
  await expect(title(page)).toHaveText("Planera veckan");
  await expect(button(page, week)).toHaveAttribute("aria-pressed", "true");
}
