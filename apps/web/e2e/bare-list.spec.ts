import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { createAccountInHouseholdOf, createAccountWithHousehold, openTab } from "./accounts";
import { addStore } from "./add-store";
import { basketSummary, openBasket } from "./basket";
import { box, pressAndSave } from "./check-item";
import { chooseRecipe, nextWeek, planWeek } from "./choose-recipe";
import { haveIt, openMenu, openSum, openWeeks, sheet } from "./list-sheets";
import { monday, openList, openListOnAnotherPhone, title } from "./open-list";
import { showWholePage } from "./whole-page";

const top = (page: Page) => page.getByRole("banner");
const basket = (page: Page) => page.getByRole("main").getByRole("status");
const inBasket = (page: Page) => page.getByRole("region", { name: "I korgen" }).getByRole("listitem").locator("label");
const more = (page: Page, ware: string) => page.getByRole("button", { name: new RegExp(`^Mer om ${ware}`) });
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

async function expectSheet(opened: Locator, picture: string, choices: string[]) {
  await expect(opened.getByRole("listitem")).toHaveText(choices);
  expect((await new AxeBuilder({ page: opened.page() }).analyze()).violations).toEqual([]);
  await expect(opened.page()).toHaveScreenshot(picture);
}

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

/** Everything is made up. ICA is 22 + 89 + 16 = 127 kr and City Gross 28 + 200 + 15 = 243 kr. */
async function openIca(page: Page, budget = 900) {
  const account = await createAccountWithHousehold();
  await planWeek(account, { priceLevel: "budget", budget });
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis", "600 g laxfilé", "2 dl crème fraiche", "2 st drakfrukt", "salt"]);
  await addStore(account, { chain: "ica", name: "ICA Exempel", has_card: true }, [
    { ware: "potatis", size: [1, "kg"], price: 11 },
    { ware: "laxfilé", size: [600, "g"], price: 89, more: { name: "Laxfilé Naturell", offerPrice: 89, normalPrice: 119, offerLabel: "Medlemspris" } },
    { ware: "crème fraiche", size: [2, "dl"], price: 16 },
  ]);
  await addStore(account, { chain: "citygross", name: "City Gross Exempel" }, []);
  await openList(page, account, "ICA Exempel");
  await expect(top(page)).toContainText("127 kr");
  return account;
}

test("BR-7-C, BR-7-B direkt syns bara butiken, summan, hur många som är i korgen och varorna", async ({ page }) => {
  await openIca(page);
  await expect(top(page)).toHaveText("ICA Exempel Jämför 127 kr 1 vara saknar pris");
  await expect(basket(page)).toHaveText("0 av 5 i korgen");
  await expect(page.getByRole("checkbox")).toHaveCount(5);
  for (const text of ["City Gross Exempel", "kvar av budgeten", "blir över i förpackningarna"]) await expect(page.getByText(text).filter({ visible: true })).toHaveCount(0);
  // What the campaign takes has to be known in the shop.
  await expect(page.getByRole("checkbox", { name: /^laxfilé 600 g 89\skr Extrapris .*Kräver kort\.$/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Prisdata från primat.nu" })).toBeVisible();
});

test("BR-7-C, BR-6-A ett tryck på summan öppnar jämförelsen, hur säkra priserna är, varor utan pris och budgeten", async ({ page }) => {
  await openIca(page);
  await top(page).getByText("127 kr").click({ force: true });
  const stores = sheet(page, "Hela listan i era butiker");
  await expect(stores.getByRole("button", { name: /Exempel/ })).toHaveText([/^ICA Exempel Visas nu\. Alla priser är hämtade 127\skr$/, /^City Gross Exempel 3 priser är uppskattade ca 243\skr$/]);
  for (const text of ["Tryck på en butik för att välja den.", "Skillnaden är osäker.", "Ca 773 kr kvar av budgeten", "1 vara saknar pris och är inte med i summan."]) await expect(stores).toContainText(text);
  await expect(stores.getByRole("link", { name: "Prisdata från primat.nu" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await expect(page).toHaveScreenshot("compare.png");
  await page.keyboard.press("Escape");
  await expect(stores).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Jämför" })).toBeFocused();

  await page.keyboard.press("Enter");
  await stores.getByRole("button", { name: /^City Gross/ }).click();
  await expect(stores).toHaveCount(0);
  await expect(title(page)).toHaveText("City Gross Exempel");
  await expect(title(page)).toBeFocused();
});

test("BR-6-A ett tryck på butiken som redan visas ändrar inget, så listan följer fortfarande den billigaste", async ({ page, context }) => {
  await openIca(page);
  await context.setOffline(true);
  await (await openSum(page)).getByRole("button", { name: /^ICA Exempel/ }).click();
  await expect(sheet(page)).toHaveCount(0);
  await page.waitForTimeout(300);
  await expect(top(page).getByRole("alert")).toHaveCount(0);
});

test("BR-8-B menyn följer listan när någon annan ändrar veckan, och Ångra försvinner när varan är tillbaka", async ({ page, browser }) => {
  const account = await openIca(page);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account), "ICA Exempel");
  await openMenu(page, "potatis");
  await chooseRecipe(account, "Aaa två", ["1 kg potatis"]);
  await sheet(page, "Potatis 3 × 1 kg").getByRole("button", { name: /^Har hemma/ }).click();
  await expect(page.getByText("Potatis finns hemma", { exact: true })).toBeVisible();
  await family.getByRole("button", { name: /^Lägg tillbaka potatis/ }).click();
  await expect(more(page, "potatis")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ångra" })).toHaveCount(0);
});

test("BR-7-C går veckan över budget syns det utan att öppna något", async ({ page }) => {
  await openIca(page, 100);
  await expect(top(page)).toHaveText("ICA Exempel Jämför 127 kr 1 vara saknar pris Ca 27 kr över budget");
});

test("BR-7-C varje vara har en meny med Har hemma och Välj rätt produkt, och Ångra lägger tillbaka varan som den var", async ({ page }) => {
  await openIca(page);
  await pressAndSave(page, "salt");
  await openBasket(page);
  await openMenu(page, "potatis");
  const menu = sheet(page, "Potatis 2 × 1 kg");
  await expectSheet(menu, "item-menu.png", ["Har hemma Räknas inte i summan", "Välj rätt produkt Om butikens pris saknas eller är fel", "Bevaka priset Läggs under Köper ofta", "Ta bort från listan Räknas inte som köpt"]);
  await press(page, "Stäng");
  await expect(more(page, "potatis")).toBeFocused();

  // Without an amount there is no price to correct.
  await expect((await openMenu(page, "salt")).getByRole("listitem")).toHaveText([/^Har hemma/, /^Bevaka priset/, /^Ta bort från listan/]);
  await press(page, "Stäng");
  await (await haveIt(page, "salt")).click();
  await expect(basket(page)).toHaveText("0 av 4 i korgen");
  await expect(page.getByText("Salt finns hemma", { exact: true })).toBeVisible();
  await press(page, "Ångra");
  await expect(basket(page)).toHaveText("1 av 5 i korgen");
  await expect(box(page, "salt")).toBeChecked();
  await expect(more(page, "salt")).toBeFocused();

  await openMenu(page, "potatis");
  await menu.getByRole("button", { name: /^Välj rätt produkt/ }).click();
  await expect(sheet(page, "Rätt produkt för potatis")).toBeVisible();
});

test("BR-7-C avbockade varor samlas längst ner, och med tangentbordet står man på nästa vara", async ({ page }) => {
  await openIca(page);
  await box(page, "potatis 2 × 1 kg 22 kr").focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("heading", { level: 2 }).last()).toHaveText("I korgen");
  await expect(page.getByRole("checkbox", { name: /^laxfilé/ })).toBeFocused();
  await openBasket(page);
  await expect(inBasket(page)).toHaveText([/^potatis/i]);
  // The last one has nothing after it, so the one before is next.
  for (const name of ["salt", "drakfrukt", "crème", "laxfilé"]) {
    await page.getByRole("checkbox", { name: new RegExp(`^${name}`) }).focus();
    await page.keyboard.press("Space");
  }
  await expect(basket(page)).toHaveText("5 av 5 i korgen");
  await expect(page.getByRole("checkbox", { name: /^laxfilé/ })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(inBasket(page)).toHaveCount(4);
  await expect(page.getByRole("checkbox", { name: /^laxfilé/ })).toBeFocused();
});

test("BR-7-C märket för extrapris försvinner när varan är avbockad, men priset och vad det kräver syns", async ({ page }) => {
  await openIca(page);
  await pressAndSave(page, "laxfilé 600 g 89 kr Extrapris Laxfilé Naturell. Kräver kort\\.");
  await openBasket(page);
  await expect(inBasket(page)).toHaveText("laxfilé 600 g 89 kr Laxfilé Naturell. Kräver kort.");
});

test("BR-7-C med tangentbordet rullar listan så att varan man står på syns helt", async ({ page }) => {
  await openIca(page);
  await page.setViewportSize({ width: 390, height: 420 });
  /** Between the bar with the number in the basket and the tabs. */
  const expectShown = async (name: RegExp) => {
    const row = page.getByRole("listitem").filter({ has: page.getByRole("checkbox", { name }) });
    await expect(row.getByRole("checkbox")).toBeFocused();
    await expect(async () => {
      const [bar, shown, tabs] = await Promise.all([page.locator(".basket"), row, page.getByRole("navigation", { name: "Flikar" })].map((each) => each.boundingBox()));
      expect(shown!.y).toBeGreaterThanOrEqual(bar!.y + bar!.height);
      expect(shown!.y + shown!.height).toBeLessThanOrEqual(tabs!.y);
    }).toPass({ timeout: 3000 });
  };
  const potatoes = page.getByRole("checkbox", { name: /^potatis/ });
  await potatoes.focus();
  await page.keyboard.press("Space");
  await expectShown(/^laxfilé/);
  // From the basket at the bottom back to its place at the top, which is then out of sight.
  await potatoes.focus();
  await page.keyboard.press("Space");
  await expect(inBasket(page)).toHaveCount(0);
  await expectShown(/^potatis/);
});

test("BR-7-C med fingret står listan still när en vara läggs tillbaka från korgen", async ({ page }) => {
  await openIca(page);
  await page.setViewportSize({ width: 390, height: 420 });
  const potatoes = page.getByRole("checkbox", { name: /^potatis/ });
  await potatoes.tap();
  await openBasket(page);
  await expect(inBasket(page)).toHaveCount(1);
  await potatoes.tap();
  await expect(inBasket(page)).toHaveCount(0);
  await expect(potatoes).toBeFocused();
  await expect(potatoes).not.toBeInViewport();
});

test("BR-7-C listan öppnas på den här veckan, och man byter till nästa vecka och tillbaka på listan", async ({ page }) => {
  const account = await openIca(page);
  await chooseRecipe(account, "Aaa två", ["2 dl ris"], { week: nextWeek });
  const weeks = await openWeeks(page);
  await expectSheet(weeks, "weeks.png", ["Vecka 53, den här veckan Visas nu", "Vecka 1, nästa vecka", "Välj recept"]);
  await weeks.getByRole("link", { name: /nästa vecka/ }).click();
  await expect(basket(page)).toHaveText("0 av 1 i korgen");
  await expect(page.getByRole("button", { name: "Vecka 1", exact: true })).toBeVisible();
  await openTab(page, "Lista");
  await expect(basket(page)).toHaveText("0 av 5 i korgen");
  await openWeeks(page);
  await weeks.getByRole("link", { name: /den här veckan/ }).click();
  await expect(weeks).toHaveCount(0);
});

test("BR-13-A den avskalade listan ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 st citron", "600 g laxfilé", "800 g högrev", "1 l mjölk", "2 dl crème fraiche", "2 burk kidneybönor", "1 kg potatis", "2 dl ris"]);
  await addStore(account, { chain: "ica", name: "ICA Supermarket" }, [
    { ware: "citron", size: [1, "st"], price: 6 },
    { ware: "laxfilé", size: [600, "g"], price: 89, more: { offerPrice: 89, normalPrice: 119 } },
    { ware: "mjölk", size: [1, "l"], price: 14 },
    { ware: "crème fraiche", size: [2, "dl"], price: 16 },
  ]);
  await openList(page, account, "ICA Supermarket");
  for (const name of [/^potatis/, /^ris/]) await page.getByRole("checkbox", { name }).click();
  await expect(basketSummary(page)).toHaveText("I korgen 2");
  await expect(basket(page)).toHaveText("2 av 8 i korgen");
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await showWholePage(page);
  await expect(page).toHaveScreenshot("bare-list.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, main label, a:visible").all()) {
    const { width = 0, height = 0 } = (await target.boundingBox()) ?? {};
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
  await openSum(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
