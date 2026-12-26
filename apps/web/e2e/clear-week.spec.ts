import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, signIn } from "./accounts";
import { chooseRecipe, nextWeek, planWeek, suggestNothing } from "./choose-recipe";
import { goTo, newYearsDay, openListOnAnotherPhone } from "./open-list";

test.beforeEach(({ page }) => page.clock.setFixedTime(newYearsDay));

const weekRecipes = "**/rest/v1/week_recipes*";
const names = ["Ccc gryta", "Aaa lax", "Bbb soppa"];
const inOrder = ["Mån Ccc gryta", "Tis Aaa lax", "Ons Bbb soppa"];
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const count = (page: Page) => page.getByRole("contentinfo").getByRole("status");
const days = (page: Page) => page.getByRole("list", { name: "Valda recept" }).getByRole("listitem").filter({ hasNotText: "Inget valt" });
const failed = "Veckan ändrades inte. Kontrollera nätet och försök igen.";
const cleared = (page: Page) => page.getByText("Veckan är rensad");
const lunchboxes = (page: Page) => page.locator("summary");
const openWeek = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByText("av 7 valda")).toBeVisible();
};
/** Not in the order of the names, so that the order is seen to be kept. */
const chooseThree = async (account: Account) => {
  await suggestNothing(account);
  for (const name of names) await chooseRecipe(account, name, ["200 g drakfrukt"]);
};
interface Row {
  week: string;
  recipe_id: string;
  added_at: string;
  lunchboxes: number | null;
}
/** What the database has, in the order of the days. */
const savedRows = async ({ token }: Account): Promise<Row[]> => (await callSupabase("/rest/v1/week_recipes?select=week,recipe_id,added_at,lunchboxes&order=week,added_at,recipe_id", {}, token)).json();

test("BR-2-E Rensa veckan tömmer veckan för hela hushållet och listan, och Ångra lägger tillbaka samma recept, ordning och matlådor", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await chooseThree(account);
  await planWeek(account, { lunchboxes: 4 });
  await chooseRecipe(account, "Ddd nästa vecka", ["2 dl ris"], { week: nextWeek });
  const plans = async () => (await callSupabase("/rest/v1/week_plans?select=week,preferences", {}, account.token)).json();
  const plansBefore = await plans();
  const list = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  const wares = list.getByRole("main").getByRole("listitem").locator("label");
  await expect(wares).toHaveText(["Drakfrukt 1 kg"], { ignoreCase: true });

  await openWeek(page, account);
  await lunchboxes(page).click();
  await press(page, "Fler: Bbb soppa");
  await expect(lunchboxes(page)).toHaveText("Matlådor1 från Ccc gryta, 1 från Aaa lax och 2 från Bbb soppa");
  await expect.poll(async () => (await savedRows(account)).map((row) => row.lunchboxes)).toEqual([null, null, 2, null]);
  const before = await savedRows(account);

  await press(page, "Rensa veckan");
  await expect(cleared(page)).toBeVisible();
  await expect(count(page)).toHaveText("0 av 7 valda");
  await expect(page.getByRole("button", { name: "Rensa veckan" })).toHaveCount(0);
  await expect(wares).toHaveCount(0);
  expect((await savedRows(account)).map(({ week }) => week)).toEqual([nextWeek]);
  expect(await plans()).toEqual(plansBefore);

  await press(page, "Ångra");
  await expect(cleared(page)).toHaveCount(0);
  await expect(days(page)).toHaveText(inOrder);
  await expect(lunchboxes(page)).toHaveText("Matlådor1 från Ccc gryta, 1 från Aaa lax och 2 från Bbb soppa");
  await expect(wares).toHaveText(["Drakfrukt 1 kg"], { ignoreCase: true });
  expect(await savedRows(account)).toEqual(before);
  await page.reload();
  await expect(days(page)).toHaveText(inOrder);
});

test("BR-2-E det som någon annan nyss har lagt till försvinner också, och kommer tillbaka med Ångra", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseThree(account);
  await openWeek(page, account);
  await expect(count(page)).toHaveText("3 av 7 valda");
  await chooseRecipe(account, "Aaa nytt", ["2 dl ris"]);
  await press(page, "Rensa veckan");
  await expect(cleared(page)).toBeVisible();
  expect(await savedRows(account)).toEqual([]);
  await press(page, "Ångra");
  await expect(count(page)).toHaveText("4 av 7 valda");
  expect(await savedRows(account)).toHaveLength(4);
});

test("BR-2-E utan nät är recepten kvar och appen säger varför", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await chooseThree(account);
  await openWeek(page, account);
  await context.setOffline(true);
  await press(page, "Rensa veckan");
  await expect(page.getByRole("alert")).toHaveText(failed, { timeout: 12_000 });
  await expect(days(page)).toHaveText(inOrder);
  await expect(cleared(page)).toHaveCount(0);
  await context.setOffline(false);
  await press(page, "Rensa veckan");
  await expect(cleared(page)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-2-E när databasen säger nej är recepten kvar, och en ångring som inte sparades går att göra om", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseThree(account);
  await openWeek(page, account);
  const pressAndRefuse = async (name: string, shown: string) => {
    await page.route(weekRecipes, (route) => (route.request().method() === "GET" ? route.continue() : route.fulfill({ status: 400 })));
    await press(page, name);
    await expect(page.getByRole("alert")).toHaveText(failed);
    await expect(count(page)).toHaveText(shown);
    await page.unroute(weekRecipes);
  };
  await pressAndRefuse("Rensa veckan", "3 av 7 valda");
  await press(page, "Rensa veckan");
  await expect(cleared(page)).toBeVisible();
  await pressAndRefuse("Ångra", "0 av 7 valda");
  await press(page, "Ångra");
  await expect(days(page)).toHaveText(inOrder);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-2-E en rensning som sparades fast svaret försvann går att ångra", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseThree(account);
  await openWeek(page, account);
  await page.route(weekRecipes, async (route) => {
    if (route.request().method() !== "DELETE") return route.continue();
    await route.fetch();
    await route.fulfill({ status: 400 });
  });
  await press(page, "Rensa veckan");
  await expect(cleared(page)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await press(page, "Ångra");
  await expect(count(page)).toHaveText("3 av 7 valda");
  expect(await savedRows(account)).toHaveLength(3);
});

test("BR-2-E försvinner nätet mitt i en rensning går den att ångra när nätet är tillbaka", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseThree(account);
  await openWeek(page, account);
  let isGone = false;
  await page.route(weekRecipes, async (route) => {
    if (route.request().method() === "DELETE") {
      await route.fetch();
      isGone = true;
    }
    return isGone ? route.abort() : route.continue();
  });
  await press(page, "Rensa veckan");
  await expect(page.getByRole("alert")).toHaveText(failed, { timeout: 12_000 });
  await page.unroute(weekRecipes);
  await goTo(page, "Till inköpslistan");
  await goTo(page, "Recepten");
  await expect(cleared(page)).toBeVisible();
  await press(page, "Ångra");
  await expect(days(page)).toHaveText(inOrder);
  expect(await savedRows(account)).toHaveLength(3);
});

test("BR-2-E veckan fylls inte av sig själv efteråt, inte heller via inköpslistan eller när förslagen kommer sent", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const name of names) await chooseRecipe(account, name, ["2 dl ris"]);
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByRole("heading", { name: "Förslag" })).toBeVisible();
  // The list from the last time is shown at once, but the suggestions wait for the new one.
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/recipes*", async (route) => {
    await answered;
    await route.continue();
  });
  await goTo(page, "Planera");
  await goTo(page, "Hitta recept");
  await press(page, "Rensa veckan");
  await expect(cleared(page)).toBeVisible();
  answer();
  await expect(page.getByRole("heading", { name: "Förslag" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(count(page)).toHaveText("0 av 7 valda");
  await goTo(page, "Till inköpslistan");
  await goTo(page, "Recepten");
  await expect(page.getByRole("heading", { name: "Förslag" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(count(page)).toHaveText("0 av 7 valda");
  await expect(page.getByRole("button", { name: "Ångra" })).toBeVisible();
  expect(await savedRows(account)).toEqual([]);
  // Only when somebody asks for it. Then there is nothing left to undo.
  await press(page, "Föreslå en ny vecka");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(cleared(page)).toHaveCount(0);
});

test("BR-13-A Rensa veckan och Ångra ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px och med tangentbord", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseThree(account);
  await openWeek(page, account);
  const expectToFit = async (name: string) => {
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    expect((await page.getByRole("button", { name }).boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await page.setViewportSize({ width: 390, height: 844 });
  };
  await expectToFit("Rensa veckan");
  await page.getByRole("button", { name: "Rensa veckan" }).press("Enter");
  await expect(cleared(page)).toBeVisible();
  // The number follows the starter pack, and another test adds a shared recipe for a while.
  await page.getByText(/passar \d+ recept/).evaluate((element) => (element.textContent = element.textContent?.replace(/\d+ recept/, "70 recept") ?? null));
  await expect(page).toHaveScreenshot("cleared-week.png");
  await expectToFit("Ångra");
  // The pressed button is gone, and the next one is Ångra.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Ångra" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(count(page)).toHaveText("3 av 7 valda");
});
