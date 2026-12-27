import type { Page } from "@playwright/test";

/** For someone who has just joined a household. */
export const answerStartTab = (page: Page, name: "Hem" | "Lista") => page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
