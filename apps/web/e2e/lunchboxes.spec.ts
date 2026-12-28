import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold, signIn } from "./accounts";
import { call, planWeek, suggestNothing, thisWeek } from "./choose-recipe";
import { goToRecipes } from "./list-sheets";
import { goTo, monday } from "./open-list";
import { openChoices } from "./plan-screen";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

/** 100 g for each portion of a ware that no recipe in the starter pack has. */
async function saveDish(account: Account, name: string, tags: string[]) {
  const id = randomUUID();
  const ingredients = [{ original: "200 g drakfrukt", status: "clear", item: "drakfrukt", amount: 200, unit: "g" }];
  await call(account, "rpc/save_own_recipe", { id, title: name, minutes: 45, servings: 2, own_steps: null, ingredients, tags });
  return id;
}
async function chooseDish(account: Account, name: string, tags: string[]) {
  await call(account, "week_recipes", { week: thisWeek, recipe_id: await saveDish(account, name, tags) });
}
/** Four lunch boxes, two in each dish. The stew is good as one, and the salmon, chosen first, is not. */
async function planLunchboxes(account: Account, dishes: Record<string, string[]> = { "Aaa lax": ["fisk"], "Aaa gryta": ["nöt", "matlåda"] }) {
  await suggestNothing(account);
  await planWeek(account, { lunchboxes: 4 });
  for (const [name, tags] of Object.entries(dishes)) await chooseDish(account, name, tags);
}
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const pressAndSave = async (page: Page, name: string, path = "/rest/v1/week_recipes") => {
  const saved = page.waitForResponse((response) => response.url().includes(path) && ["POST", "PATCH", "DELETE"].includes(response.request().method()));
  await press(page, name);
  expect((await saved).ok()).toBe(true);
};
const openWeek = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByText("av 7 valda")).toBeVisible();
};
const openWeekOnAnotherPhone = async (browser: Browser, account: Account) => {
  const page = await browser.newPage();
  await page.clock.setFixedTime(monday);
  await openWeek(page, account);
  return page;
};
const lunchboxes = (page: Page) => page.locator("summary");
const inDish = (page: Page, name: string) => page.getByRole("group", { name, exact: true }).getByRole("status");
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
/** With two adults, a dish without lunch boxes takes 200 g. */
const expectToBuy = async (page: Page, quantity: string) => {
  await goTo(page, "Till inköpslistan");
  await expect(page.getByRole("main").getByRole("listitem").locator("label")).toHaveText([`Drakfrukt ${quantity}`], { ignoreCase: true });
};

test("BR-3-A antalet matlådor väljs med minus och plus, och finns kvar efter omladdning, bara den veckan", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await openChoices(page);
  await expect(inDish(page, "Matlådor")).toHaveText("0");
  await expect(page.getByRole("button", { name: "Färre: Matlådor" })).toBeDisabled();
  for (const name of ["Fler: Matlådor", "Fler: Matlådor", "Fler: Matlådor", "Färre: Matlådor"]) await pressAndSave(page, name, "/rpc/change_week_plan");
  await page.reload();
  await expect(page.getByText("2 vuxna, 7 middagar och 2 matlådor.")).toBeVisible();
  await press(page, "Nästa vecka");
  await expect(page.getByText("2 vuxna och 7 middagar.")).toBeVisible();
});

test("BR-3-B appen sprider matlådorna, märkta rätter först, och BR-3-A receptsidan och inköpslistan räknar likadant", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const dishes = { "Aaa lax": ["fisk"], "Aaa gryta": ["nöt", "matlåda"], "Aaa pasta": ["vego"], "Aaa pizza": ["vego"], "Aaa soppa": ["vego", "matlåda"], "Aaa sallad": ["vego"], "Aaa wok": ["vego"] };
  await planLunchboxes(account, dishes);
  await openWeek(page, account);
  const spread = "Matlådor1 från Aaa lax, 1 från Aaa gryta, 1 från Aaa pasta och 1 från Aaa soppa";
  await expect(lunchboxes(page)).toHaveText(spread);
  await expect(page.getByText("45 min, 1 matlåda")).toHaveCount(4);
  await page.getByRole("main").getByRole("link", { name: "Aaa gryta" }).click();
  await expect(page.getByText("Vecka 53, för 2 vuxna och 1 matlåda: 3 portioner")).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveText(["300 gdrakfrukt"]);
  // Also without the list of recipes that the person came from.
  await page.reload();
  await expect(page.getByText("för 2 vuxna och 1 matlåda: 3 portioner")).toBeVisible();
  await goTo(page, "Tillbaka till veckans recept");
  await page.getByRole("main").getByRole("link", { name: "Aaa pizza" }).click();
  await expect(page.getByText("Vecka 53, för 2 vuxna: 2 portioner")).toBeVisible();
  await goTo(page, "Tillbaka till veckans recept");
  await expectToBuy(page, "1,8 kg");
});

test("BR-3-A man kan byta rätt eller dela upp lådorna på flera, BR-8 och den andra i hushållet ser det, BR-8-C men inte andra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account);
  await openWeek(page, account);
  await lunchboxes(page).click();
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(lunchboxes(page)).toHaveText("Matlådor3 från Aaa lax och 1 från Aaa gryta");
  await expect(inDish(page, "Aaa gryta")).toHaveText("1");
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(lunchboxes(page)).toHaveText("Matlådor4 från Aaa lax");
  await expect(page.getByRole("button", { name: "Fler: Aaa lax" })).toBeDisabled();
  await pressAndSave(page, "Färre: Aaa lax");
  await page.reload();
  await expect(lunchboxes(page)).toHaveText("Matlådor3 från Aaa lax och 1 från Aaa gryta");

  const family = await openWeekOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(lunchboxes(family)).toHaveText("Matlådor3 från Aaa lax och 1 från Aaa gryta");
  await expectToBuy(family, "800 g");

  const other = await createAccountWithHousehold();
  await planLunchboxes(other);
  await expect(lunchboxes(await openWeekOnAnotherPhone(browser, other))).toHaveText("Matlådor2 från Aaa lax och 2 från Aaa gryta");
});

test("BR-3-A snabba tryck räknas alla, även när svaren dröjer", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account);
  await planWeek(account, { lunchboxes: 6 });
  await openWeek(page, account);
  let requests = 0;
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    if (route.request().method() === "PATCH") {
      // The first one is the slowest.
      requests += 1;
      await new Promise((resolve) => setTimeout(resolve, 900 / requests));
    }
    await route.continue();
  });
  await lunchboxes(page).click();
  for (let presses = 1; presses <= 3; presses += 1) await press(page, "Fler: Aaa lax");
  await page.getByRole("main").getByRole("link", { name: "Aaa lax" }).click();
  await expect(page.getByText("för 2 vuxna och 6 matlådor: 8 portioner")).toBeVisible();
  await expect.poll(() => requests).toBe(3);
  await page.unrouteAll({ behavior: "wait" });
  await page.reload();
  await expect(page.getByText("för 2 vuxna och 6 matlådor: 8 portioner")).toBeVisible();
});

test("BR-3-B en ensam rätt får alla även om den inte är märkt, och de lådor som man tar bort från den syns som utan rätt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account, { "Aaa lax": ["fisk"] });
  await openWeek(page, account);
  await expect(lunchboxes(page)).toHaveText("Matlådor4 från Aaa lax");
  await expect(page.getByText("saknar rätt")).toHaveCount(0);
  await lunchboxes(page).click();
  await pressAndSave(page, "Färre: Aaa lax");
  await expect(page.getByText("1 matlåda saknar rätt. Öppna Matlådor och välj en.")).toBeVisible();
  await expectToBuy(page, "500 g");
  await expect(page.getByText("1 matlåda saknar rätt och är inte med på listan. Tryck på Välj recept och ge varje matlåda en rätt.")).toBeVisible();
  await expectNoAxeErrors(page);
  await goToRecipes(page);
  await lunchboxes(page).click();
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(page.getByText("saknar rätt")).toHaveCount(0);
  await expectToBuy(page, "600 g");
  await expect(page.getByText("saknar rätt")).toHaveCount(0);
});

test("BR-3-B utan planerad vecka säger listan inget om matlådor, inte heller med en egen vara", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { lunchboxes: 10 });
  await signIn(page, account, `vecka-${thisWeek}/inkopslista`);
  await expect(page.getByText("Listan är tom. Skriv en vara längst ner.")).toBeVisible();
  await expect(page.getByText("saknar rätt")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Lägg till en vara" }).fill("Kaffe");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("checkbox", { name: /kaffe/i })).toBeVisible();
  await expect(page.getByText("saknar rätt")).toHaveCount(0);
});

test("BR-3-B tas rätten bort flyttas lådorna till en annan, eller så säger appen att de saknar rätt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account, { "Aaa gryta": ["nöt", "matlåda"], "Aaa soppa": ["vego", "matlåda"] });
  await openWeek(page, account);
  await lunchboxes(page).click();
  await pressAndSave(page, "Färre: Aaa gryta");
  await expect(lunchboxes(page)).toHaveText("Matlådor1 från Aaa gryta och 3 från Aaa soppa");
  await pressAndSave(page, "Ta bort Aaa gryta");
  await expect(lunchboxes(page)).toHaveText("Matlådor4 från Aaa soppa");
  // What was chosen for the dish is gone, also when it comes back.
  await pressAndSave(page, "Välj Aaa gryta");
  await expect(lunchboxes(page)).toHaveText("Matlådor2 från Aaa gryta och 2 från Aaa soppa");
  await pressAndSave(page, "Ta bort Aaa gryta");
  await pressAndSave(page, "Ta bort Aaa soppa");
  await expect(page.getByText("4 matlådor saknar rätt. Välj först recept till veckan.")).toBeVisible();
});

test("BR-3-B receptsidan räknar som listan med en rätt som nyss lades till, även när veckan inte går att hämta igen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account, { "Aaa lax": ["fisk"], "Aaa gryta": ["nöt", "matlåda"] });
  await planWeek(account, { lunchboxes: 1 });
  await openWeek(page, account);
  await pressAndSave(page, "Ta bort Aaa gryta");
  await page.reload();
  await expect(lunchboxes(page)).toHaveText("Matlådor1 från Aaa lax");
  await press(page, "Visa alla recept");
  await pressAndSave(page, "Välj Aaa gryta");
  await expect(lunchboxes(page)).toHaveText("Matlådor1 från Aaa gryta");
  await page.route("**/rest/v1/week_recipes*", (route) => route.abort());
  await page.getByRole("main").getByRole("link", { name: "Aaa lax" }).click();
  await expect(page.getByText("Vecka 53, för 2 vuxna: 2 portioner")).toBeVisible();
});

test("BR-3-A ett val av matlådor som inte gick att spara tas tillbaka och appen säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account);
  await openWeek(page, account);
  await lunchboxes(page).click();
  await page.route("**/rest/v1/week_recipes*", (route) => (route.request().method() === "PATCH" ? route.fulfill({ status: 400 }) : route.continue()));
  await press(page, "Fler: Aaa lax");
  await expect(page.getByRole("alert")).toHaveText("Veckan ändrades inte. Kontrollera nätet och försök igen.");
  await expect(lunchboxes(page)).toHaveText("Matlådor2 från Aaa lax och 2 från Aaa gryta");
  await page.unroute("**/rest/v1/week_recipes*");
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(lunchboxes(page)).toHaveText("Matlådor3 från Aaa lax och 1 från Aaa gryta");
});

test("BR-3-A snabba tryck som inte gick att spara lämnar inget antal kvar som databasen inte har", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account);
  await planWeek(account, { lunchboxes: 6 });
  await openWeek(page, account);
  await lunchboxes(page).click();
  let answers = 0;
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({ status: 400 });
    if (route.request().method() === "PATCH") answers += 1;
  });
  for (let presses = 1; presses <= 3; presses += 1) await press(page, "Fler: Aaa lax");
  await expect(inDish(page, "Aaa lax")).toHaveText("6");
  await expect.poll(() => answers).toBe(3);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("alert")).toHaveText("Veckan ändrades inte. Kontrollera nätet och försök igen.");
  await expect(lunchboxes(page)).toHaveText("Matlådor3 från Aaa lax och 3 från Aaa gryta");
});

test("BR-3-A den som tar bort rätten medan matlådorna sparas får inget fel", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account);
  await openWeek(page, account);
  await lunchboxes(page).click();
  const methods: string[] = [];
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    const method = route.request().method();
    if (method === "PATCH") await new Promise((resolve) => setTimeout(resolve, 300));
    if (method !== "OPTIONS") methods.push(method);
    await route.continue();
  });
  for (let presses = 1; presses <= 2; presses += 1) await press(page, "Fler: Aaa lax");
  await press(page, "Ta bort Aaa lax");
  await expect.poll(() => methods).toEqual(["PATCH", "PATCH", "DELETE"]);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(lunchboxes(page)).toHaveText("Matlådor4 från Aaa gryta");
});

test("BR-3-A när matlådorna blir färre går de fortfarande att flytta", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planLunchboxes(account);
  await openWeek(page, account);
  await lunchboxes(page).click();
  for (const name of ["Färre: Aaa lax", "Fler: Aaa lax", "Färre: Aaa gryta", "Fler: Aaa gryta"]) await pressAndSave(page, name);
  await expect(lunchboxes(page)).toHaveText("Matlådor2 från Aaa lax och 2 från Aaa gryta");
  await planWeek(account, { lunchboxes: 2 });
  await page.reload();
  await expect(lunchboxes(page)).toHaveText("Matlådor2 från Aaa lax");
  await lunchboxes(page).click();
  await pressAndSave(page, "Färre: Aaa lax");
  await expect(lunchboxes(page)).toHaveText("Matlådor1 från Aaa lax och 1 från Aaa gryta");
});

test("BR-13-A Matlådor på Välj recept ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const longTitle = "Aaa lax med dill, citron och en ovanligt lång titel som tar två rader";
  await planLunchboxes(account, { [longTitle]: ["fisk"], "Aaa gryta": ["nöt", "matlåda"] });
  await openWeek(page, account);
  await lunchboxes(page).click();
  for (const name of [`Färre: ${longTitle}`, "Färre: Aaa gryta"]) await pressAndSave(page, name);
  await expect(page.getByText("1 matlåda saknar rätt.")).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(page).toHaveScreenshot("lunchboxes.png");
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("summary, details button").all()) {
    const box = await target.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  }
});
