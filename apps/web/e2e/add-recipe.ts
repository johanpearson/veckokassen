import type { Page } from "@playwright/test";
import { sheet } from "./list-sheets";

export const addSheet = (page: Page) => sheet(page, "Lägg till recept");
export const linkField = (page: Page) => addSheet(page).getByLabel("Klistra in länk");
export const linkStatus = (page: Page) => addSheet(page).getByRole("status");
/** Already open after a shared link, or a link that did not work. */
export async function openAdd(page: Page) {
  if (!(await addSheet(page).isVisible())) await page.getByRole("button", { name: "Lägg till recept" }).click();
}
export async function fetchLink(page: Page, link: string) {
  await openAdd(page);
  await linkField(page).fill(link);
  await addSheet(page).getByRole("button", { name: "Hämta" }).click();
}
export async function writeOwn(page: Page) {
  await openAdd(page);
  await addSheet(page).getByRole("link", { name: "Skriv eget" }).click();
}
