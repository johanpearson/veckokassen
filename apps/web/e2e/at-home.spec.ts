import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { basketSummary, openBasket } from "./basket";
import { box, clickAndSave, pressAndSave } from "./check-item";
import { chooseRecipe } from "./choose-recipe";
import { listening } from "./listening";
import { goToRecipes, haveIt } from "./list-sheets";
import { goTo, monday, openList, openListOnAnotherPhone } from "./open-list";

const basket = (page: Page) => page.getByRole("main").getByRole("status");
const total = (page: Page) => page.getByRole("banner");
const atHome = (page: Page) => page.getByRole("region", { name: "Har hemma, räknas inte in" }).getByRole("listitem");
const more = (page: Page, name: string) => button(page, `Mer om ${name}`);
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

async function openListWithRecipe(page: Page) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g potatis", "2 dl ris", "salt"]);
  await openList(page, account);
  await expect(basket(page)).toHaveText("0 av 3 i korgen");
  await expect(total(page)).toContainText("56 kr");
  return account;
}

test("SYN-4-A en vara som finns hemma flyttas till en egen grupp, räknas inte in och går att flytta tillbaka", async ({ page }) => {
  await openListWithRecipe(page);
  // Something in the basket can turn out to be at home too.
  await pressAndSave(page, "ris 1 kg");
  await expect(basket(page)).toHaveText("1 av 3 i korgen");
  await clickAndSave(page, await haveIt(page, "ris 1 kg"));
  await expect(atHome(page)).toHaveText([/^ris 1 kg/u]);
  await expect(box(page, "ris 1 kg")).toHaveCount(0);
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
  await expect(total(page)).toContainText("28 kr");
  await page.reload();
  await expect(atHome(page)).toHaveCount(1);

  // Whoever uses a keyboard is still at the same item.
  await button(page, "Lägg tillbaka ris 1 kg").press("Enter");
  await expect(more(page, "ris 1 kg")).toBeFocused();
  await expect(atHome(page)).toHaveCount(0);
  await expect(box(page, "ris 1 kg")).not.toBeChecked();
  await expect(basket(page)).toHaveText("0 av 3 i korgen");
  await expect(total(page)).toContainText("56 kr");
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").getByRole("button", { name: /^Har hemma/ }).press("Enter");
  await expect(button(page, "Lägg tillbaka ris 1 kg")).toBeFocused();
});

test("SYN-4-A markeringen syns direkt för hela hushållet och gäller bara den veckan", async ({ page, browser }) => {
  const account = await openListWithRecipe(page);
  await chooseRecipe(account, "Aaa senare", ["2 dl ris"], { week: "2021-W01" });
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(basket(family)).toHaveText("0 av 3 i korgen");
  await (await haveIt(page, "ris 1 kg")).click();
  await expect(atHome(family)).toHaveText([/^ris 1 kg/u]);
  await expect(total(family)).toContainText("28 kr");
  await button(family, "Lägg tillbaka ris 1 kg").click();
  await expect(atHome(page)).toHaveCount(0);
  await (await haveIt(page, "ris 1 kg")).click();

  await goToRecipes(page);
  await page.getByRole("button", { name: "Nästa vecka" }).click();
  await goTo(page, "Till inköpslistan");
  await expect(basket(page)).toHaveText("0 av 1 i korgen");
  await expect(atHome(page)).toHaveCount(0);
});

test("SYN-4-A när recepten behöver en annan mängd kommer varan tillbaka på listan", async ({ page }) => {
  const account = await openListWithRecipe(page);
  await clickAndSave(page, await haveIt(page, "ris 1 kg"));
  await chooseRecipe(account, "Aaa två", ["900 g ris"]);
  await expect(atHome(page)).toHaveCount(0);
  await expect(more(page, "ris 2 × 1 kg")).toBeVisible();
});

test("SYN-4-A utan nät går det att markera och flytta tillbaka, och ändringarna skickas när nätet är tillbaka", async ({ page, context, browser }) => {
  const account = await openListWithRecipe(page);
  await clickAndSave(page, await haveIt(page, "salt"));
  await context.setOffline(true);
  await (await haveIt(page, "ris 1 kg")).click();
  await button(page, "Lägg tillbaka salt").click();
  await expect(atHome(page)).toHaveText([/^ris 1 kg/u]);
  await expect(total(page)).toContainText("28 kr");
  await expect(page.getByRole("alert")).toContainText("Det du ändrar sparas i mobilen och skickas när nätet är tillbaka.");
  await context.setOffline(false);
  await expect(page.getByRole("alert")).toHaveCount(0);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(atHome(family)).toHaveText([/^ris 1 kg/u]);
  await expect(basket(family)).toHaveText("0 av 2 i korgen");
});

test("BR-7 en lista som sparades i mobilen före Har hemma fungerar utan nät, och dess väntande avbockning skickas", async ({ page, context }) => {
  // A fetch on its way would replace the old list.
  const isListening = listening(page);
  await openListWithRecipe(page);
  await isListening;
  await context.setOffline(true);
  await page.evaluate(() => {
    const key = "veckokassen-list";
    const phone = JSON.parse(localStorage.getItem(key) ?? "");
    for (const list of Object.values<{ checked: object; atHome?: object }>(phone.lists)) {
      list.checked = { potatis: "1 kg", salt: "" };
      delete list.atHome;
    }
    phone.waiting = [{ week: "2020-W53", item: "ris", quantity: "1 kg" }];
    localStorage.setItem(key, JSON.stringify(phone));
    // What the app does when another tab has saved.
    dispatchEvent(new StorageEvent("storage", { key }));
  });
  await openBasket(page);
  await expect(box(page, "ris 1 kg")).toBeChecked();
  await expect(box(page, "salt")).toBeChecked();
  await expect(atHome(page)).toHaveCount(0);
  await context.setOffline(false);
  await expect(basket(page)).toHaveText("1 av 3 i korgen");
  await expect(box(page, "ris 1 kg")).toBeChecked();
});

test("SYN-4-A, BR-13-A gruppen Har hemma ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis", "600 g laxfilé", "2 dl ris", "1 tsk spiskummin", `1 st ${"drakfrukt".repeat(6)}`]);
  await openList(page, account);
  await pressAndSave(page, "potatis 2 kg");
  await expect(basketSummary(page)).toHaveText("I korgen 1");
  for (const ware of ["ris", "spiskummin"]) await clickAndSave(page, await haveIt(page, ware));
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(page).toHaveScreenshot("at-home.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  const have = await haveIt(page, "drakfrukt");
  expect(await page.getByRole("dialog").evaluate((sheet) => sheet.scrollWidth)).toBe(360);
  await have.click();
  await expect(atHome(page)).toHaveCount(3);
  // Its buttons are measured too as long as it can be seen.
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, main label, a:visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
