import type { Page } from "@playwright/test";

/** For someone who has just started a household. Leaves everything but the first step unanswered. */
export async function skipGuide(page: Page) {
  for (const name of ["Nästa", "Svara senare", "Hoppa över", "Klar", "Planera första veckan"]) await page.getByRole("button", { name, exact: true }).click();
}
