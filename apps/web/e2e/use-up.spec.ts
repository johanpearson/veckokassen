import { expect, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, openTab, signIn } from "./accounts";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { goTo, monday } from "./open-list";
import { option } from "./plan-screen";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const field = (page: Page) => page.getByRole("textbox", { name: "Behöver ätas upp" });
async function write(page: Page, text: string) {
  await field(page).fill(text);
  await field(page).press("Enter");
}
/** The change shows before it is saved, so wait for the database too. */
async function add(page: Page, text: string) {
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_week_plan") && response.request().method() === "POST");
  await write(page, text);
  expect((await saved).ok()).toBe(true);
}

/** Välj recept, where the wares are to be used up. */
async function findRecipes(page: Page, wares: readonly string[], recipes: readonly (readonly [title: string, row: string, day?: number])[]) {
  const account = await createAccountWithHousehold();
  for (const [title, row, day] of recipes) await chooseRecipe(account, title, [row], day ? { day } : { week: "2026-W20" });
  await planWeek(account, { useUp: wares });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
}

test("SYN-6-A, SYN-6-B varor som behöver ätas upp skrivs in på Planera och gäller bara den veckan", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "planera");
  await add(page, "En halv purjo");
  await expect(option(page, "Ta bort purjo")).toBeVisible();
  await expect(field(page)).toHaveValue("");
  await write(page, "xylofon");
  await expect(page.getByRole("alert")).toContainText('Appen känner inte igen "xylofon".');
  for (const ware of ["grädde", "dill", "broccoli", "kyckling"]) await add(page, ware);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await write(page, "bacon");
  await expect(page.getByRole("alert")).toHaveText("Högst fem varor. Ta bort en för att lägga till en annan.");
  await expectToWorkOnPhones(page);

  await page.reload();
  await expect(page.getByRole("button", { name: /^Ta bort/ })).toHaveCount(5);
  await option(page, "Ta bort dill").click();
  await expect(page.getByRole("button", { name: /^Ta bort/ })).toHaveCount(4);
  await page.getByRole("radio", { name: "Nästa vecka" }).check();
  await expect(field(page)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ta bort/ })).toHaveCount(0);
  await openTab(page, "Hushåll");
  await page.goto("standardval");
  await expect(option(page, "Spelar ingen roll")).toBeVisible();
  await expect(field(page)).toHaveCount(0);
});

test("SYN-6-C en tom vecka får en rätt till varan på första dagen, och appen säger vad som inte fick plats", { tag: "@webkit" }, async ({ page }) => {
  // No recipe in the starter pack has watermelon.
  await findRecipes(page, ["purjo", "vattenmelon"], [["Aaa purjogryta", "1 st purjolök"]]);
  await expect(page.getByRole("contentinfo").getByRole("status")).toHaveText("7 av 7 valda");
  await expect(page.getByText("Ingen rätt i veckan använder vattenmelon.")).toBeVisible();
  const chosen = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: /^Ta bort / }), hasText: "Använder upp purjo" });
  await expect(chosen.first()).toBeVisible();
  const title = await chosen.first().getByRole("heading").textContent();
  await expectToWorkOnPhones(page);
  await openTab(page, "Hem");
  // Monday is tonight.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title ?? "");
});

test("SYN-6-D en vecka som har rätter ändras inte, men rätten med varan kommer vid Byt", async ({ page }) => {
  await findRecipes(page, ["purjo"], [["Aaa ris", "2 dl ris", 1]]);
  await expect(page.getByRole("contentinfo").getByRole("status")).toHaveText("1 av 7 valda");
  await expect(page.getByText("Ingen rätt i veckan använder purjo.")).toBeVisible();
  await expect(option(page, "Ta bort Aaa ris")).toBeVisible();
  await expect(page.locator(".choose-list").first().getByRole("listitem").nth(1)).toContainText("Använder upp purjo");
});
