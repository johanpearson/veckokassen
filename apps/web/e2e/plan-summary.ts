import { expect, type Page } from "@playwright/test";

/** The choices in short on Planera, with a row for each sentence. */
export const expectSummary = (page: Page, text: string) => expect(page.locator(".plan-summary li")).toHaveText(text.replace(/\.$/u, "").split(". "));
