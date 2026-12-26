import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { addStore, type Campaign } from "./add-store";
import { pressAndSave } from "./check-item";
import { call, chooseRecipe, nextWeek, planWeek } from "./choose-recipe";
import { goTo, newYearsDay, openList, openListOnAnotherPhone, title } from "./open-list";

const top = (page: Page) => page.getByRole("banner");
const row = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: name }).locator("label");
const others = (page: Page) => page.getByRole("list", { name: "Byt butik för veckan" }).getByRole("button");
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test.beforeEach(({ page }) => page.clock.setFixedTime(newYearsDay));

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
  await expect(top(page)).toContainText("221 kr 3 priser är uppskattade");
  await expect(others(page)).toHaveText(["ICA Exempel 345 kr 5 priser är uppskattade", "City Gross Exempel 352 kr 4 priser är uppskattade"]);
  await expect(top(page)).toContainText("Skillnaden är osäker. De flesta priserna är uppskattade för ICA Exempel och City Gross Exempel.");
  const rows = ["potatis 2 × 1 kg 22 kr", "laxfilé 2 × 400 g Extrapris 89 kr Laxfilé Naturell, Exempelfisk. Kräver köp av 2.", "fläskfilé 600 g Extrapris 65 kr Fläskfilé Färsk", "gul lök 1 kg ca 15 kr"];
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
  await expect(page.getByRole("status").filter({ hasText: "i korgen" })).toHaveText("1 av 7 i korgen");
  await others(page).filter({ hasText: "ICA" }).click();
  await expect(title(page)).toHaveText("Handla på ICA Exempel");
  await expect(title(page)).toBeFocused();
  await expect(row(page, "potatis")).toHaveText("potatis 2 kg ca 28 kr");
  await expect(row(page, "crème")).toHaveText("crème fraiche 2 dl 12 kr");
  // The size of the package is another, but the recipes need as much as before.
  await expect(page.getByRole("status").filter({ hasText: "i korgen" })).toHaveText("1 av 7 i korgen");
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
  await expect(row(page, "fläskfilé")).toHaveText("fläskfilé 600 g Extrapris 65 kr Fläskfilé Färsk");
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
  await openList(page, account, "Handla på ICA Exempel");
  await expect(page.getByRole("checkbox", { name: "smör 2 × 500 g Extrapris 80 kr Smör Normalsaltat, Exempelmejeriet. Kräver kort och köp av 2." })).toBeVisible();
  await expect(row(page, "laxfilé")).toHaveText(`laxfilé 600 g Extrapris 249 kr ${long}, Exempelfiskexportörernas Kvalitetssortiment. Kräver kort.`);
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
  await openList(page, account, "Handla på ICA Exempel");
  await expect(row(page, "jordärtskocka")).toHaveText("jordärtskocka 500 g 40 kr");
  await expect(row(page, "drakfrukt")).toHaveText("drakfrukt 2 st");
  await expect(row(page, "salt")).toHaveText("salt Receptet anger ingen mängd.");
  await expect(top(page)).toContainText("55 kr 1 pris är uppskattat");
  await expect(top(page)).toContainText("1 vara saknar pris och är inte med i summan.");
  await expect(others(page)).toHaveText(["Lidl Exempel 15 kr 1 pris är uppskattat, 2 varor saknar pris"]);
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page).toHaveScreenshot("recipe-wares.png");
  await expectNoAxeErrors(page);
  await goTo(page, "Recepten");
  await expect(page.locator(".budget")).toHaveText("Veckan kostar ca 55 kr. Det är ca 245 kr kvar av budgeten.1 vara saknar pris och är inte med i summan.");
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
