import { expect, type Page } from "@playwright/test";
import { sheet } from "./list-sheets";

export const camera = (page: Page) => sheet(page, "Håll streckkoden i rutan");
/** The latest ware, under the camera. */
export const card = (page: Page) => camera(page).getByRole("status");
export async function stop(page: Page) {
  await camera(page).getByRole("button", { name: "Stäng" }).click();
  await expect(camera(page)).toHaveCount(0);
}
