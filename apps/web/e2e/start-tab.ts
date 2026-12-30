import type { Page } from "@playwright/test";

/** For everyone the first time. */
export const answerStartTab = (page: Page, name: "Hem" | "Lista") => page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
