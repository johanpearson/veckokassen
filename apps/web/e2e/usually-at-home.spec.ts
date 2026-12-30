import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { box, pressAndSave } from "./check-item";
import { call, chooseRecipe } from "./choose-recipe";
import { listening } from "./listening";
import { goToRecipes, haveIt, openMenu } from "./list-sheets";
import { goTo, monday, openList, openListOnAnotherPhone } from "./open-list";

const question = (page: Page) => page.getByRole("region", { name: "Brukar finnas hemma" });
const answer = (page: Page, name: string) => question(page).getByRole("button", { name });
const atHome = (page: Page) => page.getByRole("region", { name: "Har hemma, räknas inte in" }).getByRole("listitem");
const total = (page: Page) => page.getByRole("banner");
const write = async (page: Page, ware: string) => {
  await page.getByRole("textbox", { name: "Lägg till en vara" }).fill(ware);
  await page.keyboard.press("Enter");
};
const undo = (page: Page) => page.getByRole("button", { name: "Ångra" });

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

/** What the household said about a ware in the two weeks before. */
const wasAtHome = async (account: Account, items: readonly string[]) => {
  for (const item of items) for (const week of ["2020-W51", "2020-W52"]) await call(account, "checked_items", { week, item, quantity: "", at_home: true });
};

const rows = ["600 g potatis", "2 dl ris", "salt", "svartpeppar"];
async function openListWithHistory(page: Page, ingredients = rows) {
  const account = await createAccountWithHousehold();
  await wasAtHome(account, ["ris", "salt", "svartpeppar", "olivolja", "potatis"]);
  await chooseRecipe(account, "Aaa ett", ingredients);
  await openList(page, account);
  return account;
}

test("SYN-4-B, SYN-4-C listan frågar om det som brukar finnas hemma, och ett tryck flyttar allt för hela hushållet och går att ångra", async ({ page, browser }) => {
  const account = await openListWithHistory(page);
  await expect(question(page)).toContainText("3 varor brukar ni ha hemma: ris, salt och svartpeppar");
  await expect(atHome(page)).toHaveCount(0);
  await expect(total(page)).toContainText("56 kr");
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));

  await answer(page, "Har hemma").click();
  await expect(question(page)).toHaveCount(0);
  await expect(atHome(page)).toHaveText([/^ris/u, /^salt/u, /^svartpeppar/u]);
  await expect(total(page)).toContainText("28 kr");
  await expect(atHome(family)).toHaveCount(3);
  await expect(question(family)).toHaveCount(0);

  await undo(page).click();
  await expect(atHome(page)).toHaveCount(0);
  await expect(total(page)).toContainText("56 kr");
  await expect(atHome(family)).toHaveCount(0);
  // It has been answered on this phone, but not on the other.
  await expect(question(page)).toHaveCount(0);
  await expect(question(family)).toBeVisible();
});

test("SYN-4-B, SYN-4-D det som är köpt, hemma, borttaget eller skrivet av hushållet är inte med i frågan", async ({ page }) => {
  await openListWithHistory(page, [...rows, "olivolja"]);
  await expect(question(page)).toContainText("4 varor");
  await pressAndSave(page, "ris 1 kg");
  await (await openMenu(page, "olivolja")).getByRole("button", { name: /^Ta bort från listan/ }).click();
  await expect(question(page)).toContainText("2 varor brukar ni ha hemma: salt och svartpeppar");
  await (await haveIt(page, "svartpeppar")).click();
  await expect(question(page)).toContainText("Salt brukar ni ha hemma");
  await write(page, "salt");
  await expect(question(page)).toHaveCount(0);
});

test("SYN-4-D en vara som hushållet har skrivit upp föreslås inte, också när den har en egen rad", async ({ page }) => {
  await openListWithHistory(page);
  await expect(question(page)).toContainText("3 varor");
  await write(page, "ris");
  await expect(question(page)).toContainText("2 varor brukar ni ha hemma: salt och svartpeppar");
});

test("SYN-4-B frågan finns för nästa vecka också, men inte på andra listor än Mat", async ({ page }) => {
  const account = await openListWithHistory(page);
  await chooseRecipe(account, "Aaa senare", ["salt"], { week: "2021-W01" });
  await goToRecipes(page);
  await page.getByRole("radio", { name: "Nästa vecka" }).check();
  await goTo(page, "Till inköpslistan");
  await expect(question(page)).toContainText("Salt brukar ni ha hemma");
  await page.getByRole("button", { name: "Ny lista" }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("Bygg");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bygg");
  await expect(question(page)).toHaveCount(0);
});

test("SYN-4-B Inte nu stänger frågan för veckan på den mobilen, också efter en omladdning", async ({ page }) => {
  await openListWithHistory(page);
  await answer(page, "Inte nu").click();
  await expect(question(page)).toHaveCount(0);
  await expect(atHome(page)).toHaveCount(0);
  await page.reload();
  await expect(box(page, "ris 1 kg")).toBeVisible();
  await expect(question(page)).toHaveCount(0);
});

test("SYN-4-C utan nät går det att svara, och svaret skickas när nätet är tillbaka", async ({ page, context, browser }) => {
  const isListening = listening(page);
  const account = await openListWithHistory(page);
  await isListening;
  await context.setOffline(true);
  await answer(page, "Har hemma").click();
  await expect(atHome(page)).toHaveCount(3);
  await context.setOffline(false);
  await expect(page.getByRole("alert")).toHaveCount(0);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(atHome(family)).toHaveCount(3);
});

test("SYN-4-B en lista som sparades i mobilen före frågan går att läsa utan nät", async ({ page, context }) => {
  const isListening = listening(page);
  await openListWithHistory(page);
  await isListening;
  await context.setOffline(true);
  await page.evaluate(() => {
    const key = "veckokassen-list";
    const phone = JSON.parse(localStorage.getItem(key) ?? "");
    for (const list of Object.values<{ usuallyAtHome?: object }>(phone.lists)) delete list.usuallyAtHome;
    localStorage.setItem(key, JSON.stringify(phone));
    // What the app does when another tab has saved.
    dispatchEvent(new StorageEvent("storage", { key }));
  });
  await expect(question(page)).toHaveCount(0);
  await expect(box(page, "ris 1 kg")).toBeVisible();
});

test("SYN-4-B, BR-13-A frågan ser ut som senast godkända skärmbild, utan axe-fel, håller i 360 px och går att svara på med tangentbordet", async ({ page }) => {
  await openListWithHistory(page);
  await expect(question(page)).toBeVisible();
  await expect(page).toHaveScreenshot("usually-at-home.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const button of await question(page).getByRole("button").all()) expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await answer(page, "Har hemma").press("Enter");
  await expect(page.getByRole("button", { name: "Lägg tillbaka ris 1 kg" })).toBeFocused();
});
