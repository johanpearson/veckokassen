import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { basketSummary, openBasket } from "./basket";
import { box, pressAndSave } from "./check-item";
import { call, chooseRecipe, nextWeek, planWeek } from "./choose-recipe";
import { title } from "./open-list";
import { expectToWorkOnPhones } from "./works-on-phones";

/** Week 53. In the past, or the app would think that the session has expired. */
const tuesday = new Date(2020, 11, 29, 12);
const wednesday = new Date(2020, 11, 30, 12);
test.beforeEach(({ page }) => page.clock.setFixedTime(wednesday));

const all = ["Måndagsrätt", "Tisdagsrätt", "Onsdagsrätt", "Torsdagsrätt", "Fredagsrätt", "Lördagsrätt", "Söndagsrätt"];
const question = (page: Page) => page.getByRole("region", { name: "Gårdagens middag" });
const press = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true }).click();
const choices = (page: Page) => page.getByRole("dialog", { name: "Flytta till" }).getByRole("listitem");
/** The one above the dock is the last. */
const said = (page: Page) => page.getByRole("status").last();
const createPlanned = async (names: readonly string[]) => {
  const account = await createAccountWithHousehold();
  for (const name of names) await chooseRecipe(account, name, ["2 dl ris"]);
  return account;
};
const openHome = async (page: Page, account: Account, shown = "Onsdagsrätt") => {
  await signIn(page, account, "");
  await expect(title(page)).toHaveText(shown);
};
/** "53 3 Aaa" for Wednesday, with the lunch boxes that somebody has chosen last. Poll after an undo, since the question is back before its last change. */
const savedDays = async ({ token }: Account): Promise<string[]> => {
  const rows: { week: string; day: number | null; lunchboxes: number | null; recipe: { title: string } }[] = await (
    await callSupabase("/rest/v1/week_recipes?select=week,day,lunchboxes,recipe:recipes(title)&order=week,day", {}, token)
  ).json();
  return rows.map(({ week, day, lunchboxes, recipe }) => [week.slice(-2), day, recipe.title, lunchboxes].filter((each) => each !== null).join(" "));
};
const whole = all.map((name, index) => `53 ${index + 1} ${name}`);

test("BR-15-E gårdagens rätt går att flytta till en ledig dag som är kvar, hela hushållet ser det och det går att ångra", async ({ page, browser }) => {
  const account = await createPlanned(all.slice(0, 5));
  await openHome(page, account);
  const family = await browser.newPage();
  await family.clock.setFixedTime(wednesday);
  await openHome(family, await createAccountInHouseholdOf(account));
  await expect(question(page)).toContainText("I går: Tisdagsrätt. Blev den inte av?");
  await press(page, "Flytta");
  // Never a day that has a dinner, or one that has passed.
  await expect(choices(page)).toHaveText(["Lördag Ledig", "Söndag Ledig"]);
  await press(page, /^Lördag/);
  await expect(said(page)).toHaveText("Rätten är flyttad");
  for (const phone of [page, family]) await expect(question(phone)).toHaveCount(0);
  expect(await savedDays(account)).toEqual([whole[0], ...whole.slice(2, 5), "53 6 Tisdagsrätt"]);
  await press(page, "Ångra");
  for (const phone of [page, family]) await expect(question(phone)).toBeVisible();
  await expect.poll(() => savedDays(account)).toEqual(whole.slice(0, 5));
});

test("BR-15-E är alla dagar upptagna går rätten till nästa vecka med sina matlådor, utan att någon annan rätt flyttas, och det går att ångra", async ({ page }) => {
  const account = await createPlanned(all);
  await callSupabase("/rest/v1/week_recipes?day=eq.2", { method: "PATCH", body: JSON.stringify({ lunchboxes: 3 }) }, account.token);
  await chooseRecipe(account, "Nästa måndag", ["salt"], { week: nextWeek });
  await openHome(page, account);
  await press(page, "Flytta");
  await expect(choices(page)).toHaveText(["Nästa vecka Första lediga dagen"]);
  await press(page, /^Nästa vecka/);
  await expect(said(page)).toHaveText("Rätten ligger i nästa vecka, och varorna på den veckans lista. Markera det ni redan har hemma.");
  await expect(question(page)).toHaveCount(0);
  const left = whole.filter((dish) => !dish.includes("Tisdagsrätt"));
  expect(await savedDays(account)).toEqual([...left, "01 1 Nästa måndag", "01 2 Tisdagsrätt 3"]);
  await press(page, "Ångra");
  await expect(question(page)).toBeVisible();
  await expect.poll(() => savedDays(account)).toEqual([...whole.map((dish) => (dish.includes("Tisdagsrätt") ? `${dish} 3` : dish)), "01 1 Nästa måndag"]);
});

test("BR-15-E finns rätten redan i nästa vecka säger appen det, och inget ändras", async ({ page }) => {
  const account = await createPlanned(all);
  const [{ id }] = await (await callSupabase("/rest/v1/week_recipes?select=id:recipe_id&day=eq.2", {}, account.token)).json();
  await call(account, "week_recipes", { week: nextWeek, recipe_id: id });
  await openHome(page, account);
  await press(page, "Flytta");
  await press(page, /^Nästa vecka/);
  await expect(said(page)).toHaveText("Rätten finns redan i nästa vecka");
  await expect(question(page)).toBeVisible();
  expect(await savedDays(account)).toEqual([...whole, "01 1 Tisdagsrätt"]);
});

test("BR-15-F har dagen hunnit bli upptagen ligger den andra rätten kvar, och appen säger att flytten inte gick", async ({ page }) => {
  const account = await createPlanned(all.slice(0, 6));
  await openHome(page, account);
  // Somebody else takes the day after it was chosen here.
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    if (route.request().method() === "PATCH") await chooseRecipe(account, "Någon annans", ["salt"]);
    await route.continue();
  });
  await press(page, "Flytta");
  await press(page, /^Söndag/);
  await expect(said(page)).toHaveText("Dagen har blivit upptagen. Rätten är inte flyttad.");
  expect(await savedDays(account)).toEqual([...whole.slice(0, 6), "53 7 Någon annans"]);
  // The day is not offered again.
  await press(page, "Flytta");
  await expect(choices(page)).toHaveText(["Nästa vecka Första lediga dagen"]);
});

test("BR-15-E försvinner nätet halvvägs till nästa vecka finns rätten kvar, och appen säger var", async ({ page }) => {
  const account = await createPlanned(all);
  await openHome(page, account);
  await page.route("**/rpc/change_week", (route) => route.abort());
  await press(page, "Flytta");
  await press(page, /^Nästa vecka/);
  await expect(said(page)).toHaveText("Rätten ligger i nästa vecka, men gick inte att ta bort från i går");
  expect(await savedDays(account)).toEqual([...whole, "01 1 Tisdagsrätt"]);
});

/** The database does what it is asked, but the answer never comes. */
const loseAnswer = (page: Page, url: string, method: string) =>
  page.route(url, async (route) => {
    if (route.request().method() !== method) return route.continue();
    await route.fetch();
    await route.abort();
  });

test("BR-15-E försvinner bara svaren finns rätten i nästa vecka, och flytten går att ångra", async ({ page }) => {
  const account = await createPlanned(all);
  await openHome(page, account);
  await loseAnswer(page, "**/rest/v1/week_recipes*", "POST");
  await loseAnswer(page, "**/rpc/change_week", "POST");
  await press(page, "Flytta");
  await press(page, /^Nästa vecka/);
  await expect(said(page)).toHaveText(/^Rätten ligger i nästa vecka, och varorna/);
  expect(await savedDays(account)).toEqual([...whole.filter((dish) => !dish.includes("Tisdagsrätt")), "01 1 Tisdagsrätt"]);
  await press(page, "Ångra");
  await expect(question(page)).toBeVisible();
  await expect.poll(() => savedDays(account)).toEqual(whole);
});

test("BR-15-E är nästa vecka full ligger rätten där som Extra, och de andra ligger kvar", async ({ page }) => {
  const account = await createPlanned(all);
  for (const name of all) await chooseRecipe(account, `Nästa ${name}`, ["salt"], { week: nextWeek });
  await openHome(page, account);
  await press(page, "Flytta");
  await press(page, /^Nästa vecka/);
  await expect(said(page)).toHaveText(/^Rätten ligger i nästa vecka, och varorna/);
  expect((await savedDays(account)).slice(6)).toEqual([...all.map((name, index) => `01 ${index + 1} Nästa ${name}`), "01 Tisdagsrätt"]);
});

test("BR-15-E det som är köpt är fortfarande avbockat när rätten flyttas inom veckan, också med matlådor som appen har fördelat", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { lunchboxes: 2 });
  const wares = ["drakfrukt", "jackfrukt", "papaya", "kiwano"];
  for (const [index, ware] of wares.entries()) await chooseRecipe(account, all[index] ?? "", [`200 g ${ware}`]);
  await page.clock.setFixedTime(tuesday);
  await openHome(page, account, "Tisdagsrätt");
  await openTab(page, "Lista");
  for (const row of ["jackfrukt 300 g", "papaya 200 g", "kiwano 200 g"]) await pressAndSave(page, row);
  await expect(basketSummary(page)).toHaveText("I korgen 3");
  await page.clock.setFixedTime(wednesday);
  await page.reload();
  await openTab(page, "Hem");
  await press(page, "Flytta");
  await press(page, /^Lördag/);
  await expect(said(page)).toHaveText("Rätten är flyttad");
  await openTab(page, "Lista");
  await openBasket(page);
  for (const row of ["jackfrukt 300 g", "papaya 200 g", "kiwano 200 g"]) await expect(box(page, row)).toBeChecked();
});

test("BR-15-E Vi åt den stänger frågan på den mobilen, och den syns inte utan en rätt i går", async ({ page }) => {
  const account = await createPlanned(all.slice(0, 5));
  await openHome(page, account);
  await press(page, "Vi åt den");
  await expect(question(page)).toHaveCount(0);
  await page.reload();
  await expect(title(page)).toHaveText("Onsdagsrätt");
  await expect(question(page)).toHaveCount(0);
  // The next day it is about another dish.
  await page.clock.setFixedTime(new Date(2020, 11, 31, 12));
  await page.reload();
  await expect(question(page)).toContainText("I går: Onsdagsrätt.");
  await page.clock.setFixedTime(new Date(2021, 0, 3, 12));
  await page.reload();
  await expect(title(page)).toHaveText("Ingen middag planerad");
  await expect(question(page)).toHaveCount(0);
});

test("BR-15-E, BR-13-A frågan om gårdagen ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  await openHome(page, await createPlanned(all));
  await expect(question(page)).toBeVisible();
  await expect(page).toHaveScreenshot("yesterday.png");
  await expectToWorkOnPhones(page);
});
