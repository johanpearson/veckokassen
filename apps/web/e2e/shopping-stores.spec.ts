import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, runSql } from "./accounts";
import { pressAndSave } from "./check-item";
import { chooseRecipe, nextWeek, planWeek } from "./choose-recipe";
import { goTo, newYearsDay, openList, openListOnAnotherPhone, title } from "./open-list";

const top = (page: Page) => page.getByRole("banner");
const row = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: name }).locator("label");
const others = (page: Page) => page.getByRole("list", { name: "Byt butik för veckan" }).getByRole("button");
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test.beforeEach(({ page }) => page.clock.setFixedTime(newYearsDay));

interface Campaign {
  readonly ware: string;
  readonly size: readonly [amount: number, unit: string];
  readonly price: number;
  readonly more?: Readonly<Record<string, number | string>>;
}
/** Everything here is made up. No other test has the same store, since prices are shared by all households. */
async function addStore({ token }: Account, store: { readonly chain: string; readonly name: string; readonly has_card?: boolean }, campaigns: readonly Campaign[]) {
  const store_id = randomUUID();
  expect((await callSupabase("/rest/v1/stores", { method: "POST", body: JSON.stringify({ ...store, store_id, is_whole: true }) }, token)).ok).toBe(true);
  const prices = campaigns.map(({ ware, size: [amount, unit], price, more }) => ({ id: ware, name: ware, amount, unit, price, wares: [ware], ...more }));
  runSql(`select public.save_store_prices('${store.chain}', '${store_id}', '${JSON.stringify(prices)}', true)`);
}
async function householdWithStores() {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis", "3 st gula lökar", "600 g laxfilé", "600 g fläskfilé", "2 dl crème fraiche", "1 l mjölk", "salt"]);
  // Our own estimates are 28 + 15 + 200 + 75 + 15 + 15 = 348 kr.
  const potatoes: Campaign = { ware: "potatis", size: [1, "kg"], price: 11 };
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [
    potatoes,
    { ware: "laxfilé", size: [400, "g"], price: 60, more: { offerPrice: 44.5, normalPrice: 60, offerLabel: "2 för 89 kr" } },
    { ware: "fläskfilé", size: [600, "g"], price: 65, more: { offerPrice: 65, normalPrice: 89 } },
  ]);
  await addStore(account, { chain: "citygross", name: "City Gross Exempel" }, [potatoes, { ware: "fläskfilé", size: [600, "g"], price: 85, more: { memberPrice: 1 } }]);
  await addStore(account, { chain: "ica", name: "ICA Exempel", has_card: true }, [{ ware: "crème fraiche", size: [2, "dl"], price: 16, more: { memberPrice: 12 } }]);
  return account;
}

test("BR-6-A, BR-6-B, BR-6-C listan visar den billigaste butiken, de andras summor och vilka priser som är hämtade", async ({ page }) => {
  await openShop(page, await householdWithStores());
  // 22 + 15 + 89 + 65 + 15 + 15, where 15 is our own estimate.
  await expect(top(page)).toContainText("221 kr 3 priser är uppskattade");
  await expect(others(page)).toHaveText(["ICA Exempel 345 kr 5 priser är uppskattade", "City Gross Exempel 352 kr 4 priser är uppskattade"]);
  await expect(top(page)).toContainText("Skillnaden är osäker. De flesta priserna är uppskattade för ICA Exempel och City Gross Exempel.");
  const rows = ["potatis 2 × 1 kg 22 kr", "laxfilé 2 × 400 g Extrapris 89 kr", "fläskfilé 600 g Extrapris 65 kr", "gul lök 1 kg ca 15 kr"];
  for (const text of rows) await expect(row(page, text.replace(/ \d.*/u, ""))).toHaveText(text);
  await expect(page.getByRole("contentinfo")).toContainText("ca är vårt uppskattade pris. Priser utan ca är butikens.");
  await expect(page.getByRole("link", { name: "Prisdata från primat.nu" })).toHaveAttribute("href", "https://primat.nu");
  // The bar at the bottom would cover the middle of a full page.
  await page.setViewportSize({ width: 390, height: 1200 });
  await expect(page).toHaveScreenshot("shopping-stores.png");
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("header button, label, a").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

async function openShop(page: Page, account: Account) {
  await openList(page, account, "Handla på Lidl Exempel");
}
async function chooseWithoutNetwork(page: Page) {
  await page.context().setOffline(true);
  await others(page).filter({ hasText: "ICA" }).click();
  await expect(top(page).getByRole("alert")).toHaveText("Butiken byttes inte. Kontrollera nätet och försök igen.");
}

test("BR-6-A en annan butik kan väljas för hela hushållet, bara den veckan, och bockarna är kvar", async ({ page, browser }) => {
  const account = await householdWithStores();
  await chooseRecipe(account, "Aaa två", ["600 g fläskfilé"], { week: nextWeek });
  await openShop(page, account);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account), "Handla på Lidl Exempel");
  await page.getByRole("checkbox", { name: /^potatis/ }).click();
  await expect(page.getByRole("status")).toHaveText("1 av 7 i korgen");
  await others(page).filter({ hasText: "ICA" }).click();
  await expect(title(page)).toHaveText("Handla på ICA Exempel");
  await expect(title(page)).toBeFocused();
  await expect(row(page, "potatis")).toHaveText("potatis 2 kg ca 28 kr");
  await expect(row(page, "crème")).toHaveText("crème fraiche 2 dl 12 kr");
  // The size of the package is another, but the recipes need as much as before.
  await expect(page.getByRole("status")).toHaveText("1 av 7 i korgen");
  await page.reload();
  for (const phone of [page, family]) await expect(title(phone)).toHaveText("Handla på ICA Exempel");
  await expectNoAxeErrors(page);
  await goTo(page, "Recepten");
  await page.getByRole("button", { name: "Nästa vecka", exact: true }).click();
  await goTo(page, "Till inköpslistan");
  await expect(title(page)).toHaveText("Handla på Lidl Exempel");
});

test("BR-6-A utan nät går butikens priser och summor att läsa, och ett butiksbyte som inte sparas säger det", async ({ page }) => {
  const account = await householdWithStores();
  await planWeek(account, { priceLevel: "budget", budget: 300 });
  await openShop(page, account);
  await expect(top(page)).toContainText("Ca 79 kr kvar av budgeten");
  await chooseWithoutNetwork(page);
  await expectNoAxeErrors(page);
  await page.getByRole("button", { name: /^Hemma: laxfilé 2 × 400 g/ }).click();
  await expect(top(page)).toContainText("132 kr");
  await expect(title(page)).toHaveText("Handla på Lidl Exempel");
  await expect(row(page, "fläskfilé")).toHaveText("fläskfilé 600 g Extrapris 65 kr");
});

test("BR-6-A utan nät säger appen genast att butiken inte byttes, även när en hämtning hänger", async ({ page }) => {
  await openShop(page, await householdWithStores());
  await expect(others(page)).not.toHaveCount(0);
  const prices = "**/rest/v1/rpc/prices_for_list*";
  await page.route(prices, () => {});
  const hanging = page.waitForRequest(prices);
  // The app fetches the list again when the network is back.
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await hanging;
  await chooseWithoutNetwork(page);
});

test("BR-6-C när priserna inte går att hämta visas listan ändå, med uppskattade priser", async ({ page }) => {
  const account = await householdWithStores();
  await page.route("**/rest/v1/rpc/prices_for_list*", (route) => route.fulfill({ status: 500, json: {} }));
  await openList(page, account);
  await expect(top(page)).toContainText("348 kr uppskattat för vecka 53");
  await expect(page.getByRole("link", { name: "Prisdata från primat.nu" })).toHaveCount(0);
  await page.unroute("**/rest/v1/rpc/prices_for_list*");
  await pressAndSave(page, "salt");
  await page.reload();
  await expect(title(page)).toHaveText("Handla på Lidl Exempel");
});

test("BR-6-A försvinner nätet medan priserna hämtas finns de senaste kvar, och listan säger att den är gammal", async ({ page }) => {
  await openShop(page, await householdWithStores());
  await expect(top(page)).toContainText("221 kr");
  await page.route("**/rest/v1/rpc/prices_for_list*", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("Vi når inte servern. Listan hämtades 1 januari kl. 12:00.");
  await expect(title(page)).toHaveText("Handla på Lidl Exempel");
  await expect(top(page)).toContainText("221 kr");
});
