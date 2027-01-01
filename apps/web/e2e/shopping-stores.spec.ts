import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { addStore, type Campaign } from "./add-store";
import { openBasket } from "./basket";
import { pressAndSave } from "./check-item";
import { call, chooseRecipe, nextWeek, planWeek } from "./choose-recipe";
import { goToRecipes, haveIt, openSum, sheet } from "./list-sheets";
import { goTo, monday, openList, openListOnAnotherPhone, title } from "./open-list";
import { showWholePage } from "./whole-page";

const top = (page: Page) => page.getByRole("banner");
const row = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: name }).locator("label");
/** In the sheet, the chosen one first. */
const stores = (page: Page) => sheet(page).getByRole("listitem").getByRole("button");
const sums = (page: Page) => top(page).getByRole("button", { name: "Jämför" });
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

async function householdWithStores() {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis", "3 st gula lökar", "600 g laxfilé", "600 g fläskfilé", "2 dl crème fraiche", "1 l mjölk", "salt"]);
  // Our own estimates are 28 + 15 + 200 + 75 + 15 + 15 = 348 kr.
  const potatoes: Campaign = { ware: "potatis", size: [1, "kg"], price: 11 };
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [
    potatoes,
    { ware: "laxfilé", size: [400, "g"], price: 60, more: { name: "Laxfilé Naturell", brand: "Exempelfisk", offerPrice: 44.5, normalPrice: 60, offerLabel: "2 för 89 kr" } },
    { ware: "fläskfilé", size: [600, "g"], price: 65, more: { name: "Fläskfilé Färsk", offerPrice: 65, normalPrice: 89 } },
  ]);
  await addStore(account, { chain: "citygross", name: "City Gross Exempel" }, [potatoes, { ware: "fläskfilé", size: [600, "g"], price: 85, more: { memberPrice: 1 } }]);
  await addStore(account, { chain: "ica", name: "ICA Exempel", has_card: true }, [{ ware: "crème fraiche", size: [2, "dl"], price: 16, more: { memberPrice: 12 } }]);
  return account;
}

test("BR-6-A, BR-6-B, BR-6-C listan visar den billigaste butiken, de andras summor och vilka priser som är hämtade", async ({ page }) => {
  await openShop(page, await householdWithStores());
  // 22 + 15 + 89 + 65 + 15 + 15, where 15 is our own estimate.
  await expect(top(page)).toContainText("221 kr");
  const compared = await openSum(page);
  await expect(stores(page)).toHaveText(["Lidl Exempel Visas nu. 3 priser är uppskattade ca 221 kr", "ICA Exempel 5 priser är uppskattade ca 345 kr", "City Gross Exempel 4 priser är uppskattade ca 352 kr"]);
  await expect(compared).toContainText("Skillnaden är osäker. De flesta priserna är uppskattade för ICA Exempel och City Gross Exempel.");
  await expect(compared).toContainText("Priser utan ca är butikens.");
  await page.keyboard.press("Escape");
  await expect(compared).toBeHidden();
  const rows = ["potatis 2 × 1 kg 22 kr", "laxfilé 2 × 400 g 89 kr Extrapris Laxfilé Naturell, Exempelfisk. Kräver köp av 2.", "fläskfilé 600 g 65 kr Extrapris Fläskfilé Färsk", "gul lök 1 kg ca 15 kr"];
  for (const text of rows) await expect(row(page, text.replace(/ \d.*/u, ""))).toHaveText(text);
  await expect(page.getByRole("contentinfo")).toContainText("ca är vårt uppskattade pris.");
  await expect(page.getByRole("link", { name: "Prisdata från primat.nu" })).toHaveAttribute("href", "https://primat.nu");
  await showWholePage(page);
  await expect(page).toHaveScreenshot("shopping-stores.png");
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, label, a:visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

async function openShop(page: Page, account: Account) {
  await openList(page, account, "Lidl Exempel");
}
async function chooseWithoutNetwork(page: Page) {
  await page.context().setOffline(true);
  await openSum(page);
  await stores(page).filter({ hasText: "ICA" }).click();
  await expect(top(page).getByRole("alert")).toHaveText("Butiken byttes inte. Kontrollera nätet och försök igen.");
}

test("BR-6-A en annan butik kan väljas för hela hushållet, bara den veckan, och bockarna är kvar", async ({ page, browser }) => {
  const account = await householdWithStores();
  await chooseRecipe(account, "Aaa två", ["600 g fläskfilé"], { week: nextWeek });
  await openShop(page, account);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account), "Lidl Exempel");
  await page.getByRole("checkbox", { name: /^potatis/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "av 7 i korgen" })).toHaveText("1 av 7 i korgen");
  await openSum(page);
  await stores(page).filter({ hasText: "ICA" }).click();
  await expect(title(page)).toHaveText("ICA Exempel");
  await expect(title(page)).toBeFocused();
  await openBasket(page);
  await expect(row(page, "potatis")).toHaveText("potatis 2 kg ca 28 kr");
  await expect(row(page, "crème")).toHaveText("crème fraiche 2 dl 12 kr");
  // The size of the package is another, but the recipes need as much as before.
  await expect(page.getByRole("status").filter({ hasText: "av 7 i korgen" })).toHaveText("1 av 7 i korgen");
  await page.reload();
  for (const phone of [page, family]) await expect(title(phone)).toHaveText("ICA Exempel");
  await expectNoAxeErrors(page);
  await goToRecipes(page);
  await page.getByRole("radio", { name: "Nästa vecka" }).check();
  await goTo(page, "Till inköpslistan");
  await expect(title(page)).toHaveText("Lidl Exempel");
});

test("BR-6-A utan nät går butikens priser och summor att läsa, och ett butiksbyte som inte sparas säger det", async ({ page }) => {
  const account = await householdWithStores();
  await planWeek(account, { priceLevel: "budget", budget: 300 });
  await openShop(page, account);
  await expect(await openSum(page)).toContainText("Ca 79 kr kvar av budgeten");
  await page.keyboard.press("Escape");
  await chooseWithoutNetwork(page);
  await expectNoAxeErrors(page);
  await (await haveIt(page, "laxfilé 2 × 400 g")).click();
  await expect(top(page)).toContainText("132 kr");
  await expect(title(page)).toHaveText("Lidl Exempel");
  await expect(row(page, "fläskfilé")).toHaveText("fläskfilé 600 g 65 kr Extrapris Fläskfilé Färsk");
});

test("BR-6-B, BR-6-D, BR-6-E extrapriset säger vilken produkt det gäller och vad det kräver, även när namnet är långt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 kg smör", "600 g laxfilé", "600 g fläskfilé", "1 l mjölk"]);
  const long = "Laxfilé Naturell Portionsbitar Skinn- och Benfri Djupfryst Femhundragramsförpackning";
  await addStore(account, { chain: "ica", name: "ICA Exempel", has_card: true }, [
    { ware: "smör", size: [500, "g"], price: 55, more: { name: "Smör Normalsaltat", brand: "Exempelmejeriet", memberMultiPrice: 40, memberMultiCount: 2, offerPrice: 40, normalPrice: 55 } },
    { ware: "laxfilé", size: [600, "g"], price: 249, more: { name: long, brand: "Exempelfiskexportörernas Kvalitetssortiment", offerPrice: 249, normalPrice: 299, offerLabel: "Medlemspris" } },
    { ware: "fläskfilé", size: [600, "g"], price: 65, more: { name: "Fläskfilé Färsk", brand: "Exempelgården" } },
  ]);
  await openList(page, account, "ICA Exempel");
  await expect(page.getByRole("checkbox", { name: "smör 2 × 500 g 80 kr Extrapris Smör Normalsaltat, Exempelmejeriet. Kräver kort och köp av 2." })).toBeVisible();
  await expect(row(page, "laxfilé")).toHaveText(`laxfilé 600 g 249 kr Extrapris ${long}, Exempelfiskexportörernas Kvalitetssortiment. Kräver kort.`);
  await expect(row(page, "fläskfilé")).toHaveText("fläskfilé 600 g 65 kr");
  await expect(row(page, "mjölk")).toHaveText("mjölk 1 l ca 15 kr");
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    for (const part of await page.getByRole("main").getByRole("listitem").locator("strong, button, small").all()) {
      const box = await part.boundingBox();
      expect((box?.x ?? width) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    }
  }
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page).toHaveScreenshot("offer-products.png");
  await expectNoAxeErrors(page);
});

test("BR-6-A, BR-6-B, BR-6-C en vara som saknas i prislistan får butikens pris, och listan säger vad som saknar pris eller mängd", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { priceLevel: "budget", budget: 300 });
  await chooseRecipe(account, "Aaa ett", ["300 g jordärtskocka", "2 st drakfrukt", "1 l mjölk", "salt"]);
  const store_id = await addStore(account, { chain: "ica", name: "ICA Exempel" }, [{ ware: "jordärtskocka", size: [500, "g"], price: 40 }, { ware: "drakfrukt", size: [400, "g"], price: 30 }]);
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, []);
  // As the nightly job does.
  for (const ware of ["jordärtskocka", "drakfrukt"]) await call(account, "rpc/save_ware_search", { ware, chain: "ica", store_id, hits: [] });
  // Lidl has a lower sum, but only since it lacks a price.
  await openList(page, account, "ICA Exempel");
  await expect(row(page, "jordärtskocka")).toHaveText("jordärtskocka 500 g 40 kr");
  await expect(row(page, "drakfrukt")).toHaveText("drakfrukt 2 st");
  await expect(row(page, "salt")).toHaveText("salt Receptet anger ingen mängd.");
  await expect(top(page)).toContainText("55 kr");
  // Said for each store, since they differ.
  await expect(await openSum(page)).not.toContainText("är inte med i summan");
  await expect(stores(page)).toHaveText(["ICA Exempel Visas nu. 1 pris är uppskattat, 1 vara saknar pris ca 55 kr", "Lidl Exempel 1 pris är uppskattat, 2 varor saknar pris ca 15 kr"]);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page).toHaveScreenshot("recipe-wares.png");
  await expectNoAxeErrors(page);
  await goToRecipes(page);
  await expect(page.locator(".budget")).toHaveText("Veckan kostar ca 55 kr. Det är ca 245 kr kvar av budgeten.1 vara saknar pris och är inte med i summan.");
});

test("BR-6-A utan nät säger appen genast att butiken inte byttes, även när en hämtning hänger", async ({ page }) => {
  await openShop(page, await householdWithStores());
  await expect(sums(page)).toBeVisible();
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
  await expect(top(page)).toContainText("348 kr");
  await expect(page.getByRole("link", { name: "Prisdata från primat.nu" })).toHaveCount(0);
  await page.unroute("**/rest/v1/rpc/prices_for_list*");
  await pressAndSave(page, "salt");
  await page.reload();
  await expect(title(page)).toHaveText("Lidl Exempel");
});

test("BR-6-A försvinner nätet medan priserna hämtas finns de senaste kvar, och listan säger att den är gammal", async ({ page }) => {
  await openShop(page, await householdWithStores());
  await expect(top(page)).toContainText("221 kr");
  await page.route("**/rest/v1/rpc/prices_for_list*", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("Vi når inte servern. Listan hämtades 28 december kl. 12:00.");
  await expect(title(page)).toHaveText("Lidl Exempel");
  await expect(top(page)).toContainText("221 kr");
});
