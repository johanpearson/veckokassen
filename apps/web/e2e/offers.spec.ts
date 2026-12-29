import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountWithHousehold, signIn } from "./accounts";
import { addStore } from "./add-store";
import { call, chooseRecipe, planWeek } from "./choose-recipe";
import { goToRecipes, openSum } from "./list-sheets";
import { goTo, monday, title } from "./open-list";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const row = (page: Page, name: string) => page.locator(".choose-list li").filter({ hasText: name });
const names = (page: Page) => page.locator(".choose-list h2");
const budget = (page: Page) => page.getByRole("main").locator(".budget");
const source = (page: Page) => page.getByRole("link", { name: "Prisdata från primat.nu" });
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

/** Without choosing it for the week. Two adults need 500 g. */
const saveRecipe = (account: Account, id: string, [name, ware, tag]: readonly [name: string, ware: string, tag: string]) =>
  call(account, "rpc/save_own_recipe", { id, title: name, minutes: 20, servings: 2, own_steps: null, tags: [tag], ingredients: [{ original: ware, status: "clear", item: ware, amount: 500, unit: "g" }] });
const openWeek = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(names(page).first()).toBeVisible();
};

/** Made up. For 500 g in Lidl the salmon is 40 kr, the pork 60, the mince 70 and the cod 90. City Gross is dearer. */
async function householdWithCampaigns() {
  const account = await createAccountWithHousehold();
  const recipes = [["Ugnslax", "laxfilé", "fisk"], ["Kokt torsk", "torskfilé", "fisk"], ["Stekt fläskfilé", "fläskfilé", "fläsk"], ["Nötfärsbiffar", "nötfärs", "nöt"]] as const;
  // A suggested week has its days by id, and the screenshot shows them.
  const ids = recipes.map(() => randomUUID()).sort();
  for (const [index, recipe] of recipes.entries()) await saveRecipe(account, ids[index] ?? "", recipe);
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [
    { ware: "laxfilé", size: [500, "g"], price: 40, more: { offerPrice: 40, normalPrice: 119 } },
    { ware: "torskfilé", size: [500, "g"], price: 90 },
    { ware: "fläskfilé", size: [500, "g"], price: 60 },
    { ware: "nötfärs", size: [500, "g"], price: 70 },
  ]);
  await addStore(account, { chain: "citygross", name: "City Gross Exempel" }, ["laxfilé", "torskfilé", "fläskfilé"].map((ware) => ({ ware, size: [500, "g"] as const, price: 150 })).concat({ ware: "nötfärs", size: [500, "g"] as const, price: 65 }));
  await planWeek(account, { priceLevel: "budget", budget: 300, dinners: 3 });
  return account;
}

test("BR-5-C, BR-5-A med budget kommer det billigaste i veckans butik först, förslaget säger varför och summan är listans", async ({ page }) => {
  await openWeek(page, await householdWithCampaigns());
  expect((await names(page).allInnerTexts()).slice(0, 4)).toEqual(["Ugnslax", "Stekt fläskfilé", "Nötfärsbiffar", "Kokt torsk"]);
  await expect(row(page, "Ugnslax")).toContainText("20 min, ca 20 kr/portion");
  await expect(row(page, "Ugnslax").locator(".offer")).toHaveText("Laxfilé på extrapris");
  await expect(page.locator(".choose-list .offer")).toHaveCount(1);
  // 40 + 60 + 70.
  await expect(budget(page)).toHaveText("Veckan kostar ca 170 kr. Det är ca 130 kr kvar av budgeten.");
  await expect(source(page)).toHaveAttribute("href", "https://primat.nu");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot("offers.png");
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  await goTo(page, "Till inköpslistan");
  await expect(title(page)).toHaveText("Lidl Exempel");
  await expect(page.getByRole("banner")).toContainText("170 kr");
  await expect(await openSum(page)).toContainText("Ca 130 kr kvar av budgeten");
});

test("BR-6-A en annan butik för veckan ändrar priserna och budgeten på Recepten, och receptet visar samma pris", async ({ page }) => {
  await openWeek(page, await householdWithCampaigns());
  await expect(budget(page)).toContainText("ca 170 kr");
  await goTo(page, "Till inköpslistan");
  await (await openSum(page)).getByRole("button", { name: /City Gross/ }).click();
  await expect(title(page)).toHaveText("City Gross Exempel");
  await goToRecipes(page);
  // 150 + 150 + 65.
  await expect(budget(page)).toContainText("Ca 65 kr över budget");
  await expect(names(page).first()).toHaveText("Nötfärsbiffar");
  await expect(page.locator(".offer")).toHaveCount(0);
  await row(page, "Ugnslax").getByRole("link").click();
  await expect(page.getByText("2 portioner, ca 75 kr/portion")).toBeVisible();
  await expect(source(page)).toBeVisible();
  await expectNoAxeErrors(page);
  // Then the other recipes in the week are not known until they have been fetched.
  await page.reload();
  await expect(page.getByText("2 portioner, ca 75 kr/portion")).toBeVisible();
});

test("BR-5-C så billigt som möjligt planerar veckan efter butikens priser", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const [name, ware] of [["Ugnslax", "laxfilé"], ["Kokt torsk", "torskfilé"]] as const) await saveRecipe(account, randomUUID(), [name, ware, "fisk"]);
  // Cheaper than any of the app's own recipes, and dearer than most of them.
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [
    { ware: "laxfilé", size: [500, "g"], price: 5 },
    { ware: "torskfilé", size: [500, "g"], price: 190 },
  ]);
  await planWeek(account, { priceLevel: "cheapest", dinners: 3 });
  await openWeek(page, account);
  await expect(page.getByRole("contentinfo").getByRole("status")).toHaveText("3 av 3 valda");
  await expect(page.getByRole("button", { name: "Ta bort Ugnslax" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ta bort Kokt torsk" })).toHaveCount(0);
  await expect(names(page).first()).toHaveText("Ugnslax");
});

test("BR-6-C går priserna inte att hämta räknar Recepten med våra uppskattade", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa smör", ["500 g smör"]);
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "smör", size: [500, "g"], price: 30 }]);
  await planWeek(account, { priceLevel: "budget", budget: 100 });
  await page.route("**/rest/v1/rpc/prices_for_list*", (route) => route.fulfill({ status: 500, json: {} }));
  await openWeek(page, account);
  await expect(budget(page)).toContainText("Veckan kostar ca 60 kr");
  await expect(source(page)).toHaveCount(0);
  await page.unroute("**/rest/v1/rpc/prices_for_list*");
  await page.reload();
  await expect(budget(page)).toContainText("Veckan kostar ca 30 kr");
  await expect(source(page)).toBeVisible();
});
