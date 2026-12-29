import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountWithHousehold, signIn } from "./accounts";
import { clickAndSave } from "./check-item";
import { call, chooseRecipe, planWeek, thisWeek } from "./choose-recipe";
import { goToRecipes, haveIt, openSum } from "./list-sheets";
import { goTo, monday, openList } from "./open-list";
import { openChoices } from "./plan-screen";
import { expectNoAxeErrors } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const field = (page: Page) => page.getByLabel("Budget, kr per vecka");
const titles = (page: Page) => page.getByRole("main").locator(".choose-list h2");
const top = (page: Page) => page.getByRole("banner");
/** The change shows before it is saved, so wait for the database too. */
const whenSaved = async (page: Page, change: () => Promise<unknown>) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_week_plan") && response.request().method() === "POST");
  await change();
  expect((await saved).ok()).toBe(true);
};
const isChosen = (page: Page, name: string) => expect(button(page, name)).toHaveAttribute("aria-pressed", "true");
/** Without choosing it for the week. */
const saveRecipe = (account: Account, title: string, item: string, tags = ["vego"]) => {
  const ingredients = [{ original: item, status: "clear", item, amount: item === "salt" ? null : 500, unit: item === "salt" ? null : "g" }];
  return call(account, "rpc/save_own_recipe", { id: randomUUID(), title, minutes: 20, servings: 2, own_steps: null, ingredients, tags });
};
const openWeek = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(titles(page).first()).toBeVisible();
};
const expectToWorkOnPhones = async (page: Page) => {
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, a:visible, input:not([type=checkbox]):visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
};

test("BR-5-A budget i kronor, så billigt som möjligt och spelar ingen roll finns kvar efter omladdning, bara den veckan", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await openChoices(page);
  await isChosen(page, "Spelar ingen roll");
  await expect(field(page)).toHaveCount(0);
  await whenSaved(page, () => button(page, "Budget i kronor").click());
  await expect(field(page)).toHaveValue("900");
  await field(page).fill("1 200");
  await whenSaved(page, () => field(page).press("Enter"));
  await page.reload();
  await expect(page.getByText(/ Budget 1.200 kr\.$/)).toBeVisible();
  await openChoices(page);
  await isChosen(page, "Budget i kronor");
  await expect(field(page)).toHaveValue("1200");

  await whenSaved(page, () => button(page, "Så billigt som möjligt").click());
  await expect(field(page)).toHaveCount(0);
  await page.reload();
  await openChoices(page);
  await isChosen(page, "Så billigt som möjligt");
  await whenSaved(page, () => button(page, "Budget i kronor").click());
  await expect(field(page)).toHaveValue("1200");
  await page.getByRole("radio", { name: "Nästa vecka" }).check();
  await openChoices(page);
  await isChosen(page, "Spelar ingen roll");
});

test("BR-5-A ett belopp som inte går att spara förklaras, och det gamla gäller", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { priceLevel: "budget", budget: 700 });
  await signIn(page, account);
  await openChoices(page);
  for (const wrong of ["", "0", "100000", "99,5", "mycket"]) {
    await field(page).fill(wrong);
    await field(page).blur();
    await expect(page.getByRole("alert")).toHaveText("Skriv ett belopp i hela kronor, från 1 till 99 999.");
  }
  await expect(field(page)).toHaveAccessibleDescription(/^Skriv ett belopp/);
  await field(page).fill("700");
  await field(page).blur();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.reload();
  await openChoices(page);
  await expect(field(page)).toHaveValue("700");
});

test("BR-13-A prisvalet ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { priceLevel: "budget" });
  await signIn(page, account);
  await openChoices(page);
  await expect(page.getByRole("region", { name: "Pris" })).toHaveScreenshot("price.png");
  await expectToWorkOnPhones(page);
});

test("BR-5-A en vecka över budget visar hur mycket och bytena som sänker mest, och ett byte sänker summan", async ({ page }) => {
  const account = await createAccountWithHousehold();
  // Butter is 60 kr for 500 g and rice 28 kr for 1 kg, and the salt costs nothing.
  await saveRecipe(account, "Aac gratis", "salt");
  await saveRecipe(account, "Aad fisk", "salt", ["fisk"]);
  await saveRecipe(account, "Aae okänd", "drakfrukt");
  await chooseRecipe(account, "Aaa smör", ["500 g smör"]);
  await chooseRecipe(account, "Aab ris", ["2 dl ris"]);
  await planWeek(account, { priceLevel: "budget", budget: 70, fisk: 0 });
  await openWeek(page, account);
  const budget = page.getByRole("main").locator(".budget");
  await expect(budget.getByRole("heading", { name: "Ca 18 kr över budget" })).toBeVisible();
  await expect(budget).toContainText("Med hela förpackningar landar veckan på ca 88 kr. Budgeten är 70 kr.");
  const swaps = budget.getByRole("listitem");
  await expect(swaps.first()).toContainText("Aaa smör till Aac gratis sänker med ca 60 kr");
  await expect(budget).not.toContainText(/Aad fisk|Aae okänd/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot("over-budget.png");
  await expectToWorkOnPhones(page);

  await button(page, "Byt Aaa smör mot Aac gratis").click();
  await expect(budget).toHaveText("Veckan kostar ca 28 kr. Det är ca 42 kr kvar av budgeten.");
  await expect(button(page, "Ta bort Aac gratis")).toBeVisible();
  await expect(titles(page).filter({ hasText: "Aaa smör" })).toHaveCount(0);
  await goTo(page, "Till inköpslistan");
  await expect(top(page)).toContainText("28 kr");
  await expect(await openSum(page)).toContainText("Ca 42 kr kvar av budgeten");
});

test("BR-5-A utan ett billigare byte säger appen det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa smör", ["500 g smör"]);
  // No week follows this, and no other recipe is of the same kind.
  await planWeek(account, { priceLevel: "budget", budget: 50, fisk: 0, vego: 0, kyckling: 0, nöt: 0, fläsk: 0 });
  await openWeek(page, account);
  await expect(page.getByText("Vi hittar inga byten som sänker summan.")).toBeVisible();
});

test("BR-5-B så billigt som möjligt väljer den billigaste veckan, sorterar efter pris och märker det som saknar pris", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const free = ["Aaa 1", "Aaa 2", "Aaa 3", "Aaa 4", "Aaa 5", "Aaa 6"];
  for (const title of free) await saveRecipe(account, title, "salt");
  // Looks free, if nobody says that a price is missing.
  await saveRecipe(account, "Aab okänd", "drakfrukt");
  await planWeek(account, { priceLevel: "cheapest" });
  await openWeek(page, account);
  await expect(page.getByRole("contentinfo").getByRole("status")).toHaveText("7 av 7 valda");
  for (const title of free) await expect(button(page, `Ta bort ${title}`)).toBeVisible();
  expect((await titles(page).allInnerTexts()).slice(0, 6).toSorted()).toEqual(free);
  await expect(page.getByRole("main").locator(".budget")).toHaveCount(0);

  // After the free ones, and without the one that has no price.
  const ours = page.locator(".choose-list h2 + .support").filter({ hasText: "Veckokassen" });
  const prices = (await ours.allInnerTexts()).map((text) => Number(/ca (\d+) kr\/portion, (?:[\d\s]+kcal\/portion, )?Veckokassen$/u.exec(text)?.[1]));
  expect(prices.length).toBeGreaterThan(2);
  expect(prices.every(Number.isFinite)).toBe(true);
  expect(prices).toEqual(prices.toSorted((a, b) => a - b));
  await button(page, "Visa alla recept").click();
  await expect(page.getByRole("link", { name: "Aab okänd" })).toContainText("20 min, 1 vara utan pris");
});

test("BR-2-A med så billigt som möjligt ger Föreslå en ny vecka en annan som är lika billig, och säger när det inte finns fler", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const title of ["Aaa 1", "Aaa 2"]) await saveRecipe(account, title, "salt");
  await planWeek(account, { priceLevel: "cheapest", dinners: 1 });
  await openWeek(page, account);
  const another = async () => {
    await button(page, "Föreslå en ny vecka").click();
    await page.getByRole("dialog").getByRole("button", { name: "Föreslå en ny vecka" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  };
  const chosen = page.getByRole("button", { name: /^Ta bort Aaa/ });
  await expect(chosen).toHaveCount(1);
  const first = await chosen.getAttribute("aria-label");
  const other = first?.endsWith("1") ? "Ta bort Aaa 2" : "Ta bort Aaa 1";
  await another();
  await expect(button(page, other)).toBeVisible();
  const none = page.getByText("Det finns ingen annan vecka som är nästan lika billig. Ändra valen eller byt ett recept.");
  await expect(none).toHaveCount(0);
  await another();
  await expect(none).toBeVisible();
  await expect(button(page, other)).toBeVisible();
  await expectToWorkOnPhones(page);
});

test("BR-5-A listan visar hur mycket som är kvar av budgeten, även utan nät och när något finns hemma", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g potatis", "2 dl ris", "1 st drakfrukt"]);
  await planWeek(account, { priceLevel: "budget", budget: 50 });
  await openList(page, account);
  await expect(top(page)).toContainText("Ca 6 kr över budget");
  await clickAndSave(page, await haveIt(page, "ris 1 kg"));
  await expect(top(page)).not.toContainText("budget");
  await expect(await openSum(page)).toContainText("Ca 22 kr kvar av budgeten");
  await expect(page).toHaveScreenshot("left-of-budget.png");
  await page.keyboard.press("Escape");
  await goToRecipes(page);
  await expect(page.getByRole("main").locator(".budget")).toHaveText(/^Veckan kostar ca 28 kr\. Det är ca 22 kr kvar av budgeten\.1 vara saknar pris/);
  await goTo(page, "Till inköpslistan");
  await context.setOffline(true);
  await expect(await openSum(page)).toContainText("Ca 22 kr kvar av budgeten");
  await context.setOffline(false);
  await expectToWorkOnPhones(page);

  await call(account, "rpc/change_week_plan", { week: thisWeek, change: { priceLevel: "any" } });
  await page.reload();
  await expect(top(page)).toContainText("28 kr");
  await expect(await openSum(page)).not.toContainText("budget");
});
