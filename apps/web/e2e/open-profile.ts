import { expect, type Page } from "@playwright/test";
import { signIn } from "./accounts";
import { goTo, title } from "./open-list";

export async function openProfile(page: Page, account: { email: string }) {
  await signIn(page, account, "familj");
  await goTo(page, "Min profil");
  await expect(title(page)).toHaveText("Min profil");
}
