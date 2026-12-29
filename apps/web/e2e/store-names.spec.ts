import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, openTab } from "./accounts";
import { addStore } from "./add-store";
import { call, chooseRecipe } from "./choose-recipe";
import { openMenu, openSum } from "./list-sheets";
import { goTo, monday, openList, title } from "./open-list";
import { expectStill } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

/** Made up. The first and the last are saved without their chain, the way Primat names some stores. */
const saved = [
  { chain: "citygross", name: "Exempelstad", prices: [{ ware: "potatis", size: [1, "kg"], price: 11 }] },
  { chain: "ica", name: "ICA Supermarket Exempelstad", prices: [] },
  { chain: "coop", name: "Exempelby", prices: [] },
] as const;
const shown = ["City Gross Exempelstad", "ICA Supermarket Exempelstad", "Coop Exempelby"];

async function householdWithSavedStores() {
  const account = await createAccountWithHousehold();
  for (const { chain, name, prices } of saved) {
    const store_id = await addStore(account, { chain, name }, prices);
    await call(account, "rpc/save_ware_search", { ware: "smör", chain, store_id, hits: [] });
  }
  await chooseRecipe(account, "Aaa ett", ["500 g smör", "1 kg potatis"]);
  return account;
}
async function expectAccessible(page: Page) {
  await expectStill(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.setViewportSize({ width: 390, height: 844 });
}

test("BR-6-A inköpslistan visar kedjans namn i rubriken, jämförelsen och när ett pris rättas", async ({ page }) => {
  await openList(page, await householdWithSavedStores(), "City Gross Exempelstad");
  const stores = await openSum(page);
  for (const name of shown) await expect(stores.getByRole("button", { name: new RegExp(`^${name} `) })).toBeVisible();
  await expect(stores).toContainText(/uppskattade för (?=.*ICA Supermarket Exempelstad)(?=.*Coop Exempelby)/);
  await expectAccessible(page);
  await expect(page).toHaveScreenshot("store-names.png");
  await page.keyboard.press("Escape");
  await (await openMenu(page, "smör")).getByRole("button", { name: /^Rätta priset/ }).click();
  const dialog = page.getByRole("dialog", { name: "Rätta priset på smör" });
  await expect(dialog).toContainText("500 g på City Gross Exempelstad.");
  await dialog.getByLabel("Vad kostade 500 g?").fill("50");
  await dialog.getByRole("button", { name: "Spara" }).click();
  await expect(page.getByText("Ert pris för smör på City Gross Exempelstad är sparat.")).toBeVisible();
});

test("BR-6-A Våra butiker och Koppla varorna visar kedjans namn på sparade butiker, utan en ny sökning", async ({ page }) => {
  await openList(page, await householdWithSavedStores(), "City Gross Exempelstad");
  await page.goto("");
  await openTab(page, "Hushåll");
  await goTo(page, "Våra butiker");
  await expect(title(page)).toHaveText("Våra butiker");
  for (const name of shown) {
    await expect(page.getByRole("checkbox", { name: new RegExp(`^${name}`) })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: `Vi har medlemskort i ${name}`, exact: true })).toBeVisible();
  }
  await expectAccessible(page);
  await goTo(page, "Koppla varorna");
  await page.getByRole("button", { name: /^Ej kopplade/ }).click();
  for (const name of shown) await expect(page.getByRole("term").filter({ hasText: new RegExp(`^${name}$`) })).toBeVisible();
  await page.getByRole("button", { name: "Ändra: smör" }).click();
  for (const name of shown) await expect(page.getByLabel(name, { exact: true })).toBeVisible();
  await expectAccessible(page);
});
