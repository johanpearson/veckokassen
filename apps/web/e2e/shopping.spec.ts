import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, signIn } from "./accounts";

type Account = Awaited<ReturnType<typeof createAccountWithHousehold>>;

// Week 53. In the past, or the app would think that the session has expired.
const newYearsDay = new Date(2021, 0, 1, 12);
const thisWeek = "2020-W53";
test.beforeEach(({ page }) => page.clock.setFixedTime(newYearsDay));

/** "2 st gul lök", or only "salt". */
function ingredient(original: string) {
  const [, amount, unit = null, item = original] = /^([\d.]+) (\S+) (.+)$/u.exec(original) ?? [];
  return { original, status: "clear", item, amount: amount ? Number(amount) : null, unit };
}
async function call(account: Account, path: string, body: object) {
  const response = await callSupabase(`/rest/v1/${path}`, { method: "POST", body: JSON.stringify(body) }, account.token);
  expect(response.ok).toBe(true);
}
/** Saves the recipe and puts it in the week. */
async function chooseRecipe(account: Account, title: string, rows: string[], week = thisWeek) {
  const id = randomUUID();
  await call(account, "rpc/save_own_recipe", { id, title, minutes: 20, servings: 4, own_steps: null, ingredients: rows.map(ingredient) });
  await call(account, "week_recipes", { week, recipe_id: id });
}
const goTo = (page: Page, link: string) => page.getByRole("link", { name: link }).click();
const openList = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await goTo(page, "Till inköpslistan");
  await expect(title(page)).toHaveText("Inköpslista");
};
const openListOnAnotherPhone = async (browser: Browser, account: Account) => {
  const page = await browser.newPage();
  await page.clock.setFixedTime(newYearsDay);
  await openList(page, account);
  return page;
};
const title = (page: Page) => page.getByRole("heading", { level: 1 });
const basket = (page: Page) => page.getByRole("status");
const box = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });
const items = (page: Page) => page.getByRole("main").getByRole("listitem");
/** The change shows before it is saved, so wait for the database too. */
const pressAndSave = async (page: Page, name: string) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rest/v1/checked_items") && ["POST", "DELETE"].includes(response.request().method()));
  await box(page, name).click();
  expect((await saved).ok()).toBe(true);
};
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("BR-7-A, BR-7-B veckans recept blir en lista med sammanslagna varor i butikens ordning", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "600 g potatis", "salt och svartpeppar", "5 dl vatten", "1 st drakfrukt", "50 g smör"]);
  await chooseRecipe(account, "Aaa två", ["2 st gula lökar", "1 kg potatis", "1 tsk salt", "2 msk smör"]);
  await chooseRecipe(account, "Aaa nästa vecka", ["1 kg morötter"], "2021-W01");
  await openList(page, account);
  await expect(items(page)).toHaveText(["Gul lök 3 st", "Potatis 1,6 kg", "Smör 50 g + 2 msk", "Salt 1 tsk och lite till", "Svartpeppar", "Drakfrukt 1 st"], { ignoreCase: true });
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Frukt och grönt", "Mejeri och ägg", "Skafferi och frys", "Övrigt"]);
  await expect(basket(page)).toHaveText("0 av 6 i korgen");
});

test("BR-7 en avbockad vara stryks, räknas och finns kvar, BR-8 även för den andra i hushållet, BR-8-C men inte för andra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const rows = ["1 st gul lök", "600 g potatis", "salt"];
  await chooseRecipe(account, "Aaa ett", rows);
  await openList(page, account);
  await pressAndSave(page, "potatis 600 g");
  await pressAndSave(page, "salt");
  await expect(basket(page)).toHaveText("2 av 3 i korgen");
  await expect(page.getByText("potatis 600 g")).toHaveCSS("text-decoration-line", "line-through");
  await page.reload();
  await expect(basket(page)).toHaveText("2 av 3 i korgen");
  await expect(box(page, "potatis 600 g")).toBeChecked();
  await expect(box(page, "gul lök 1 st")).not.toBeChecked();

  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(basket(family)).toHaveText("2 av 3 i korgen");
  await pressAndSave(family, "potatis 600 g");
  await page.reload();
  await expect(basket(page)).toHaveText("1 av 3 i korgen");

  const other = await createAccountWithHousehold();
  await chooseRecipe(other, "Aaa ett", rows);
  const stranger = await openListOnAnotherPhone(browser, other);
  await expect(basket(stranger)).toHaveText("0 av 3 i korgen");
});

test("BR-7 när veckan ändras är bara varor med samma mängd fortfarande avbockade", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "600 g potatis", "salt"]);
  await chooseRecipe(account, "Aaa två", ["1 kg potatis", "salt", "2 dl ris"]);
  await openList(page, account);
  for (const name of ["gul lök 1 st", "potatis 1,6 kg", "salt", "ris 2 dl"]) await pressAndSave(page, name);
  await expect(basket(page)).toHaveText("4 av 4 i korgen");
  await goTo(page, "Recepten");
  await page.getByRole("button", { name: "Ta bort Aaa två" }).click();
  await goTo(page, "Till inköpslistan");
  await expect(items(page)).toHaveCount(3);
  await expect(basket(page)).toHaveText("2 av 3 i korgen");
  await expect(box(page, "potatis 600 g")).not.toBeChecked();
  // The new amount can be checked as well.
  await pressAndSave(page, "potatis 600 g");
  await page.reload();
  await expect(basket(page)).toHaveText("3 av 3 i korgen");
});

test("BR-7 en avbockning som inte sparades tas tillbaka och appen säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "salt"]);
  await openList(page, account);
  await expect(box(page, "salt")).toBeEnabled();
  await page.route("**/rest/v1/checked_items*", (route) => route.fulfill({ status: 400 }));
  await box(page, "salt").click();
  await expect(page.getByRole("alert")).toHaveText("Avbockningen sparades inte. Kontrollera nätet och försök igen.");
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
  await expect(box(page, "salt")).toBeEnabled();
  await page.route("**/rest/v1/checked_items*", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await box(page, "salt").click();
  await goTo(page, "Recepten");
  await goTo(page, "Till inköpslistan");
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
});

test("BR-7 när avbockningarna inte går att nå visas listan, men den säger inte att korgen är tom", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 st gul lök", "salt"]);
  await page.route("**/rest/v1/checked_items*", (route) => route.fulfill({ status: 500 }));
  await openList(page, account);
  await expect(page.getByRole("alert")).toHaveText("Vi når inte det som är avbockat. Kontrollera nätet och försök igen.", { timeout: 12_000 });
  await expect(box(page, "salt")).toBeDisabled();
  await expect(basket(page)).toBeEmpty();
  await expectNoAxeErrors(page);
  await page.unroute("**/rest/v1/checked_items*");
  await page.getByRole("button", { name: "Försök igen" }).click();
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
});

test("BR-7 utan valda recept säger listan vad man kan göra, och bakåt leder till recepten", async ({ page }) => {
  await openList(page, await createAccountWithHousehold());
  await expect(page.getByText("Inga recept är valda för vecka 53. Gå till Recepten och välj, så fylls listan.")).toBeVisible();
  await expectNoAxeErrors(page);
  await page.evaluate(() => void setTimeout(() => history.back()));
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
});

test("BR-13-A Inköpslistan ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis", "3 st gula lökar", "1 kg morötter", "500 g palsternackor", "1 kruka dill", "2 st citron", "4 klyfta vitlök", "2 st röda paprikor"]);
  await chooseRecipe(account, "Aaa två", ["600 g laxfilé", "600 g fläskfilé", "800 g högrev", "2 dl crème fraiche", "100 g smör", "smör", "500 g vitkål", "1 st vitkål"]);
  await chooseRecipe(account, "Aaa tre", ["2 burk kidneybönor", "salt och svartpeppar", `1 st ${"drakfrukt".repeat(6)}`]);
  await openList(page, account);
  for (const name of ["potatis 2 kg", "gul lök 3 st", "morötter 1 kg"]) await pressAndSave(page, name);
  await expect(basket(page)).toHaveText("3 av 18 i korgen");
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(page).toHaveScreenshot("shopping.png", { fullPage: true });
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("label, a").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
