import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { basketSummary, openBasket } from "./basket";
import { box, clickAndSave, pressAndSave } from "./check-item";
import { chooseRecipe, suggestNothing } from "./choose-recipe";
import { listening } from "./listening";
import { goToRecipes, openSum } from "./list-sheets";
import { goTo, monday, openList, openListOnAnotherPhone, title } from "./open-list";
import { showWholePage } from "./whole-page";

const basket = (page: Page) => page.getByRole("main").getByRole("status");
/** What is written on each row, without its button. */
const items = (page: Page) => page.getByRole("main").getByRole("listitem").locator("label");
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

test("BR-7-A, BR-7-B veckans recept blir en lista med sammanslagna varor i butikens ordning", { tag: "@webkit" }, async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "600 g potatis", "salt och svartpeppar", "5 dl vatten", "1 st drakfrukt", "50 g smör"]);
  await chooseRecipe(account, "Aaa två", ["2 st gula lökar", "1 kg potatis", "1 tsk salt", "2 msk smör", "drakfrukt"]);
  await chooseRecipe(account, "Aaa nästa vecka", ["1 kg morötter"], { week: "2021-W01" });
  await openList(page, account);
  await expect(items(page)).toHaveText(["Gul lök 1 kg ca 15 kr", "Potatis 2 kg ca 28 kr", "Smör 500 g ca 60 kr", "Salt 1 kg ca 14 kr", "Svartpeppar Receptet anger ingen mängd.", "Drakfrukt 1 st och lite till"], { ignoreCase: true });
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Frukt och grönt", "Mejeri och ägg", "Skafferi och frys", "Övrigt"]);
  await expect(basket(page)).toHaveText("0 av 6 i korgen");
  // The sum of the rows.
  await expect(page.getByRole("banner")).toContainText("117 kr");
  await expect(page.getByRole("contentinfo")).toHaveText("ca är vårt uppskattade pris.");
  const about = await openSum(page);
  for (const text of ["4 priser är uppskattade.", "1 vara saknar pris och är inte med i summan.", "Ni behöver varor för ca 37 kr. Resten blir över i förpackningarna."]) await expect(about).toContainText(text);
});

test("BR-7-A, BR-7-B flera förpackningar skrivs ut, och utan kända priser visas ingen summa men antalet utan pris", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g blandfärs", "3 st citron", "citron", "2 burk majs"]);
  await openList(page, account);
  await expect(items(page)).toHaveText([/^citron 3 st och lite till ca \d+\skr$/, /^blandfärs 2 × 500 g ca \d+\skr$/, /^majs 2 burkar ca \d+\skr$/]);
  await expect(await openSum(page)).not.toContainText("saknar pris");

  // Nothing is left over from whole lemons, so the list does not say so.
  const whole = await createAccountWithHousehold();
  await chooseRecipe(whole, "Aaa ett", ["3 st citron"]);
  await expect(await openSum(await openListOnAnotherPhone(browser, whole))).not.toContainText("blir över");

  const other = await createAccountWithHousehold();
  await chooseRecipe(other, "Aaa ett", ["1 st drakfrukt"]);
  page = await openListOnAnotherPhone(browser, other);
  await expect(items(page)).toHaveText(["drakfrukt 1 st"]);
  await expect(page.getByRole("banner")).toHaveText("Inköpslista Om summan");
  await expect(await openSum(page)).toContainText("1 vara saknar pris");
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
});

test("BR-7 en avbockad vara stryks, räknas och finns kvar, BR-8 även för den andra i hushållet, BR-8-C men inte för andra", { tag: "@webkit" }, async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const rows = ["1 st gul lök", "600 g potatis", "salt"];
  await chooseRecipe(account, "Aaa ett", rows);
  await openList(page, account);
  await pressAndSave(page, "potatis 2 kg");
  await pressAndSave(page, "salt");
  await expect(basket(page)).toHaveText("2 av 3 i korgen");
  await openBasket(page);
  for (const text of ["potatis", "2 kg"]) await expect(page.getByText(text, { exact: true })).toHaveCSS("text-decoration-line", "line-through");
  await page.reload();
  await expect(basket(page)).toHaveText("2 av 3 i korgen");
  await openBasket(page);
  await expect(box(page, "potatis 2 kg")).toBeChecked();
  await expect(box(page, "gul lök 1 kg")).not.toBeChecked();

  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(basket(family)).toHaveText("2 av 3 i korgen");
  await openBasket(family);
  await pressAndSave(family, "potatis 2 kg");
  await page.reload();
  await expect(basket(page)).toHaveText("1 av 3 i korgen");

  const other = await createAccountWithHousehold();
  await chooseRecipe(other, "Aaa ett", rows);
  const stranger = await openListOnAnotherPhone(browser, other);
  await expect(basket(stranger)).toHaveText("0 av 3 i korgen");
});

test("BR-7 när veckan ändras är bara varor med samma mängd fortfarande avbockade", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "600 g drakfrukt", "salt"]);
  await chooseRecipe(account, "Aaa två", ["1 kg drakfrukt", "salt", "2 dl ris"]);
  await openList(page, account);
  for (const name of ["gul lök 1 kg", "drakfrukt 1,6 kg", "salt", "ris 1 kg"]) await pressAndSave(page, name);
  await expect(basket(page)).toHaveText("4 av 4 i korgen");
  await goToRecipes(page);
  await page.getByRole("button", { name: "Ta bort Aaa två" }).click();
  await goTo(page, "Till inköpslistan");
  await openBasket(page);
  await expect(items(page)).toHaveCount(3);
  await expect(basket(page)).toHaveText("2 av 3 i korgen");
  await expect(box(page, "drakfrukt 600 g")).not.toBeChecked();
  // The new amount can be checked as well.
  await pressAndSave(page, "drakfrukt 600 g");
  await page.reload();
  await expect(basket(page)).toHaveText("3 av 3 i korgen");
});

test("BR-7 en avbockning som databasen inte tar emot tas tillbaka och appen säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "salt"]);
  const isListening = listening(page);
  await openList(page, account);
  await isListening;
  await expect(box(page, "salt")).toBeVisible();
  await page.route("**/rest/v1/checked_items*", (route) => route.fulfill({ status: 400 }));
  await box(page, "salt").click();
  await expect(page.getByRole("alert")).toHaveText("Ändringen gick inte att spara. Försök igen.");
  await expect(box(page, "salt")).not.toBeChecked();
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
  await page.unroute("**/rest/v1/checked_items*");
  await pressAndSave(page, "salt");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-7 en avbockning som fortfarande sparas är kvar när man går till recepten och tillbaka", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "salt"]);
  await openList(page, account);
  await expect(box(page, "salt")).toBeVisible();
  await page.route("**/rest/v1/checked_items*", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await box(page, "salt").click();
  await goToRecipes(page);
  await goTo(page, "Till inköpslistan");
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
});

test("BR-7 när avbockningarna inte går att nå säger appen det, och inte att korgen är tom", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "salt"]);
  await page.route("**/rest/v1/checked_items*", (route) => route.fulfill({ status: 500 }));
  await openList(page, account);
  await expect(page.getByRole("alert")).toHaveText("Vi når inte listan. Kontrollera nätet och försök igen.", { timeout: 12_000 });
  await expect(basket(page)).toHaveCount(0);
  await expectNoAxeErrors(page);
  await page.unroute("**/rest/v1/checked_items*");
  await page.getByRole("button", { name: "Försök igen" }).click();
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
});

test("BR-7 utan valda recept säger listan vad man kan göra, och bakåt leder till recepten", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await suggestNothing(account);
  await openList(page, account);
  await expect(page.getByText("Listan är tom. Skriv en vara längst ner.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Välj recept" })).toHaveAttribute("href", /vecka-2020-W53$/);
  await expectNoAxeErrors(page);
  await page.evaluate(() => void setTimeout(() => history.back()));
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
});

test("BR-7-A, BR-7-B ett litet mått står under namnet, läses upp med varan och följer med till Har hemma", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa soppa", ["1.35 tsk hummerfond", "1 kg potatis"]);
  await openList(page, account);
  const fond = page.getByRole("checkbox", { name: /^hummerfond .*Receptet behöver 1,5 tsk/ });
  await expect(fond).toBeVisible();
  await clickAndSave(page, fond);
  await page.reload();
  await expect(basketSummary(page)).toHaveText("I korgen 1");
  await openBasket(page);
  await clickAndSave(page, fond);
  await page.getByRole("button", { name: /^Mer om hummerfond/ }).click();
  await page.getByRole("button", { name: /^Har hemma/ }).click();
  await expect(page.getByRole("region", { name: "Har hemma, räknas inte in" })).toContainText("hummerfond Receptet behöver 1,5 tsk");
  await page.setViewportSize({ width: 360, height: 741 });
  await expectNoAxeErrors(page);
});

test("BR-13-A Inköpslistan ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis", "3 st gula lökar", "1 kg morötter", "500 g palsternackor", "1 kruka dill", "2 st citron", "4 klyfta vitlök", "2 st röda paprikor"]);
  await chooseRecipe(account, "Aaa två", ["600 g laxfilé", "600 g fläskfilé", "800 g högrev", "2 dl crème fraiche", "100 g smör", "smör", "500 g vitkål", "1 st vitkål"]);
  await chooseRecipe(account, "Aaa tre", ["2 burk kidneybönor", "salt och svartpeppar", `1 st ${"drakfrukt".repeat(6)}`]);
  await openList(page, account);
  for (const name of ["potatis 2 kg", "gul lök 1 kg", "morötter 1 kg"]) await pressAndSave(page, name);
  await expect(basketSummary(page)).toHaveText("I korgen 3");
  await expect(basket(page)).toHaveText("3 av 18 i korgen");
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await showWholePage(page);
  await expect(page).toHaveScreenshot("shopping.png");
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("label, a:visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
