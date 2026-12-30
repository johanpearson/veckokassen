import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import type { StoreProduct } from "@veckokassen/domain";
import { type Account, callSupabase, createAccountWithHousehold, runSql } from "./accounts";
import { addStore } from "./add-store";
import { chooseRecipe } from "./choose-recipe";
import { openMenu, sheet } from "./list-sheets";
import { monday, openList } from "./open-list";

/** Made up. */
const product = (id: string, name: string): StoreProduct => ({ id, gtin: null, name, brand: "Exempel", amount: 1, unit: "kg", isForSale: true });
const plain = product("a", "Potatis Fast");
const other = product("b", "Potatis Mjölig");

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const chooser = (page: Page) => sheet(page, "Rätt produkt för potatis");
const reviewed = async ({ token }: Account) => (await callSupabase("/rest/v1/store_wares?select=ware,product&is_reviewed=eq.true", {}, token)).json();
async function openChooser(page: Page) {
  await (await openMenu(page, "potatis")).getByRole("button", { name: /^Välj rätt produkt/ }).click();
}

/** The potatoes are linked by the app and have the price of the store. The rice has no certain hit, so its price is our own. */
async function openPotatoes(page: Page, searched = ["potatis", "ris"]) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis", "2 dl ris"]);
  const store_id = await addStore(account, { chain: "ica", name: "ICA Exempel" }, [{ ware: "potatis", size: [1, "kg"], price: 11 }]);
  for (const ware of searched) {
    const body = JSON.stringify({ ware, chain: "ica", store_id, hits: [plain, other], certain: ware === "potatis" ? plain : undefined });
    expect((await callSupabase("/rest/v1/rpc/save_ware_search", { method: "POST", body }, account.token)).ok).toBe(true);
  }
  await openList(page, account, "ICA Exempel");
  return account;
}

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

test("BR-6-F rätt produkt väljs från varan i listan, bara för den varan", async ({ page }) => {
  const account = await openPotatoes(page);
  await openChooser(page);
  await expect(chooser(page)).toContainText("Potatis Fast, Exempel, 1 kg");
  await expect(chooser(page)).toContainText("Vald av appen");
  await expect(chooser(page).getByRole("link", { name: "Prisdata från primat.nu" })).toBeVisible();
  await press(page, "Ändra: potatis");
  await chooser(page).getByLabel("ICA Exempel").selectOption("Potatis Mjölig, Exempel, 1 kg");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await expect(page).toHaveScreenshot("choose-product.png");
  await press(page, "Spara");
  await expect(chooser(page)).toContainText("Potatis Mjölig");
  await expect(chooser(page)).not.toContainText("Vald av appen");
  await expect(chooser(page)).toContainText("Butikens pris för ett nytt val kommer när priserna hämtas nästa gång.");
  await expect.poll(() => reviewed(account)).toEqual([{ ware: "potatis", product: other }]);
  await press(page, "Stäng");
  await expect(page.getByRole("button", { name: /^Mer om potatis/ })).toBeFocused();
});

test("BR-6-F en vara som inte är sökt än går inte att välja, och appen säger varför", async ({ page }) => {
  await openPotatoes(page, []);
  await openChooser(page);
  await expect(chooser(page)).toContainText("Varan är inte sökt i era butiker än. Det sker av sig själv en kväll.");
  await expect(page.getByRole("button", { name: "Ändra: potatis" })).toHaveCount(0);
});

test("BR-6-F utan nät säger appen att valet inte går att göra", async ({ page }) => {
  await openPotatoes(page);
  await page.route("**/rest/v1/stores*", (route) => route.abort());
  await openChooser(page);
  await expect(chooser(page).getByRole("alert")).toHaveText("Vi når inte varorna. Kontrollera nätet och försök igen.", { timeout: 20_000 });
});

test("BR-6 går det inte att spara säger appen det, och valet ligger kvar", async ({ page }) => {
  const account = await openPotatoes(page);
  await openChooser(page);
  await press(page, "Ändra: potatis");
  await chooser(page).getByLabel("ICA Exempel").selectOption("Finns inte i butiken");
  await page.route("**/rest/v1/store_wares*", (route) => route.abort());
  await press(page, "Spara");
  await expect(chooser(page).getByRole("alert")).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
  await expect(chooser(page).getByLabel("ICA Exempel")).toHaveValue("missing");
  expect(await reviewed(account)).toEqual([]);
});

test("BR-6-F är priset uppskattat går det både att välja produkt och att skriva vad man betalade", async ({ page }) => {
  const account = await openPotatoes(page);
  const menu = await openMenu(page, "ris");
  await expect(menu.getByRole("button", { name: /^Rätta priset/ })).toBeVisible();
  await menu.getByRole("button", { name: /^Välj rätt produkt/ }).click();
  const rice = sheet(page, "Rätt produkt för ris");
  await expect(rice).toContainText("Inte vald, 2 träffar");
  await press(page, "Ändra: ris");
  await rice.getByLabel("ICA Exempel").selectOption("Finns inte i butiken");
  await press(page, "Spara");
  await expect(rice).toContainText("Finns inte");
  await expect.poll(() => reviewed(account)).toEqual([{ ware: "ris", product: null }]);
  // A wrong answer can still be changed.
  await press(page, "Stäng");
  await (await openMenu(page, "ris")).getByRole("button", { name: /^Välj rätt produkt/ }).click();
  await press(page, "Ändra: ris");
  await rice.getByLabel("ICA Exempel").selectOption("Potatis Fast, Exempel, 1 kg");
  await press(page, "Spara");
  await expect(rice).toContainText("Potatis Fast");
});

test("BR-6 ett tryck på Rätt godkänner ett förslag", async ({ page }) => {
  const account = await openPotatoes(page);
  // As when the same barcode is certain in another store.
  runSql(`update public.store_wares set product = null from public.members where members.household_id = store_wares.household_id and members.user_id = '${account.id}' and ware = 'potatis'`);
  await openChooser(page);
  await press(page, "Rätt: potatis");
  await expect(page.getByRole("button", { name: "Rätt: potatis" })).toHaveCount(0);
  await expect.poll(() => reviewed(account)).toEqual([{ ware: "potatis", product: plain }]);
});
