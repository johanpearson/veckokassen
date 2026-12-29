import { type Browser, expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { chooseRecipe, nextWeek, planEveryWeek, planWeek } from "./choose-recipe";
import { openSum } from "./list-sheets";
import { goTo, title } from "./open-list";
import { expectPlan } from "./plan-screen";
import { expectNoAxeErrors } from "./works-on-phones";

/** Week 53, as in the design. In the past, or the app would think that the session has expired. */
const wednesday = new Date(2020, 11, 30, 12);
const saturday = new Date(2021, 0, 2, 12);
test.beforeEach(({ page }) => page.clock.setFixedTime(wednesday));

const press = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).or(page.getByRole("radio", { name })).click();
const days = (page: Page) => page.getByRole("main").getByRole("listitem");
const open = (page: Page, day: string) => days(page).filter({ hasText: new RegExp(`^${day}`) }).getByRole("button").first().click();
const sheet = (page: Page) => page.getByRole("dialog");
const chosenDays = (page: Page) => page.getByRole("list", { name: "Valda recept" }).getByRole("listitem").filter({ hasNotText: "Inget valt" });
const failed = "Veckan ändrades inte. Kontrollera nätet och försök igen.";
/** The household's dishes, "3 Aaa" for Wednesday. */
const savedDays = async ({ token }: Account): Promise<string[]> => {
  const rows: { day: number | null; recipe: { title: string } }[] = await (await callSupabase("/rest/v1/week_recipes?select=day,recipe:recipes(title)&order=day", {}, token)).json();
  return rows.map(({ day, recipe }) => `${day} ${recipe.title}`);
};
const createPlanned = async (names = ["Måndagsrätt", "Tisdagsrätt", "Onsdagsrätt", "Torsdagsrätt", "Fredagsrätt"]) => {
  const account = await createAccountWithHousehold();
  for (const name of names) await chooseRecipe(account, name, ["2 dl ris"]);
  return account;
};
const openHome = async (page: Page, account: Account, shown = "Onsdagsrätt") => {
  await signIn(page, account, "");
  await expect(title(page)).toHaveText(shown);
  await expect(page.getByRole("link", { name: /kvar att handla$|^Allt är handlat$/ })).toBeVisible();
};
const openOnAnotherPhone = async (browser: Browser, account: Account) => {
  const phone = await browser.newPage();
  await phone.clock.setFixedTime(wednesday);
  await openHome(phone, await createAccountInHouseholdOf(account));
  return phone;
};
const move = async (page: Page, from: string, to: string) => {
  await open(page, from);
  await press(page, "Flytta till en annan dag");
  await press(page, new RegExp(`^${to}`));
};

test("BR-15-B en rätt flyttas till en ledig dag, byter plats med en annan och går att ångra, och hela hushållet ser det", async ({ page, browser }) => {
  const account = await createPlanned();
  await openHome(page, account);
  const family = await openOnAnotherPhone(browser, account);
  await open(page, "Fre");
  await press(page, "Flytta till en annan dag");
  await expect(sheet(page).getByRole("listitem")).toHaveText(["Onsdag Byter plats med Onsdagsrätt", "Torsdag Byter plats med Torsdagsrätt", "Lördag Ledig", "Söndag Ledig"]);
  await press(page, /^Lördag/);
  for (const phone of [page, family]) await expect(days(phone)).toHaveText([/^Tor Torsdagsrätt/, /^Fre Ingen middag/, /^Lör Fredagsrätt/, /^Sön Ingen middag/]);
  await expect(page.getByRole("status")).toHaveText("Rätten är flyttad");

  await move(page, "Tor", "Onsdag");
  for (const phone of [page, family]) {
    await expect(title(phone)).toHaveText("Torsdagsrätt");
    await expect(days(phone).first()).toHaveText(/^Tor Onsdagsrätt/);
  }
  await press(page, "Ångra");
  for (const phone of [page, family]) await expect(title(phone)).toHaveText("Onsdagsrätt");
  await expect.poll(() => savedDays(account)).toEqual(["1 Måndagsrätt", "2 Tisdagsrätt", "3 Onsdagsrätt", "4 Torsdagsrätt", "6 Fredagsrätt"]);
});

test("BR-15-B dagens rätt går också att flytta och ta bort, och den borttagna kommer tillbaka på sin dag med Ångra", async ({ page, browser }) => {
  const account = await createPlanned();
  await openHome(page, account);
  const family = await openOnAnotherPhone(browser, account);
  await press(page, "Flytta eller ta bort Onsdagsrätt");
  await press(page, "Flytta till en annan dag");
  await press(page, /^Söndag/);
  await expect(title(page)).toHaveText("Ingen middag planerad");
  await expect(days(page).last()).toHaveText(/^Sön Onsdagsrätt/);

  await open(page, "Sön");
  await press(page, "Ta bort från veckan");
  for (const phone of [page, family]) await expect(days(phone).last()).toHaveText(/^Sön Ingen middag/);
  await expect(page.getByRole("status")).toHaveText("Rätten är borttagen");
  expect(await savedDays(account)).toHaveLength(4);
  await press(page, "Ångra");
  for (const phone of [page, family]) await expect(days(phone).last()).toHaveText(/^Sön Onsdagsrätt/);
  expect(await savedDays(account)).toContain("7 Onsdagsrätt");
});

test("BR-15-B två som flyttar rätter samtidigt får samma resultat, och ingen rätt försvinner", async ({ page, browser }) => {
  const account = await createPlanned();
  await openHome(page, account);
  const family = await openOnAnotherPhone(browser, account);
  // Both have pressed before anyone gets an answer.
  let count = 0;
  let goOn = () => {};
  const both = new Promise<void>((resolve) => (goOn = resolve));
  for (const phone of [page, family]) {
    await phone.route("**/rpc/move_dish", async (route) => {
      count += 1;
      if (count === 2) goOn();
      await both;
      await route.continue();
    });
  }
  await Promise.all([move(page, "Tor", "Lördag"), move(family, "Fre", "Lördag")]);
  await expect(page.getByRole("status")).toHaveText("Rätten är flyttad");
  await expect(family.getByRole("status")).toHaveText("Rätten är flyttad");
  const saved = await savedDays(account);
  expect(saved.map((dish) => dish.slice(2)).sort()).toEqual(["Fredagsrätt", "Måndagsrätt", "Onsdagsrätt", "Tisdagsrätt", "Torsdagsrätt"]);
  expect(new Set(saved.map((dish) => dish[0])).size).toBe(5);
  const names = ["Tor", "Fre", "Lör", "Sön"].map((name, index) => new RegExp(`^${name} ${saved.find((dish) => dish.startsWith(String(index + 4)))?.slice(2) ?? "Ingen middag"}`));
  for (const phone of [page, family]) await expect(days(phone)).toHaveText(names);
});

test("BR-15-B från en tom dag läggs ett förslag till på just den dagen, även när veckan har alla sina middagar", async ({ page }) => {
  const account = await createPlanned();
  await planWeek(account, { dinners: 5 });
  await openHome(page, account);
  await open(page, "Sön");
  const recipes = page.getByRole("dialog", { name: "Middag på söndag" }).getByRole("button", { name: /min, / });
  await expect(recipes).toHaveCount(4);
  const name = await recipes.first().locator("strong").innerText();
  await recipes.first().click();
  await expect(days(page).last()).toContainText(`Sön ${name}`);
  await expect(page.getByRole("status")).toHaveText("Rätten är tillagd");
  expect(await savedDays(account)).toContain(`7 ${name}`);
});

test("BR-15-B från en tom dag går det att välja bland alla recept, och rätten hamnar på dagen", async ({ page }) => {
  const account = await createPlanned();
  await planWeek(account, { dinners: 5 });
  await openHome(page, account);
  await open(page, "Sön");
  await goTo(page, "Visa alla recept");
  await page.getByRole("button", { name: /^Välj / }).first().click();
  await expect(chosenDays(page).last()).toHaveText(/^Sön /);
  await expect.poll(async () => (await savedDays(account)).at(-1)).toMatch(/^7 /);
  // Only for that day.
  await page.getByRole("button", { name: /^Välj / }).first().click();
  await expect(page.getByRole("alert")).toHaveText("Veckan är full. Ta bort ett recept först.");
});

test("BR-15-B en dag utan middag i dag går att fylla, och utan nät säger arket det", async ({ page }) => {
  await openHome(page, await createPlanned(["Måndagsrätt"]), "Ingen middag planerad");
  await page.route("**/rest/v1/recipes*", (route) => route.fulfill({ status: 500 }));
  await page.getByRole("banner").getByRole("button", { name: "Lägg till en rätt" }).click();
  await expect(page.getByRole("dialog", { name: "Middag på onsdag" })).toContainText("Vi når inte förslagen. Kontrollera nätet och försök igen.");
  await page.unroute("**/rest/v1/recipes*");
  await press(page, "Stäng");
  await page.getByRole("banner").getByRole("button", { name: "Lägg till en rätt" }).click();
  await sheet(page).getByRole("button", { name: /min, / }).first().click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Visa receptet" })).toBeVisible();
});

test("BR-15-B en flytt som inte sparades säger det, och rätten ligger kvar", async ({ page }) => {
  await openHome(page, await createPlanned());
  await page.route("**/rpc/*", (route) => route.fulfill({ status: 400 }));
  await move(page, "Fre", "Lördag");
  await expect(page.getByRole("alert")).toHaveText(failed);
  await expect(days(page)).toHaveText([/^Tor Torsdagsrätt/, /^Fre Fredagsrätt/, /^Lör Ingen middag/, /^Sön Ingen middag/]);
  await page.unroute("**/rpc/*");
  await move(page, "Fre", "Lördag");
  await expect(days(page).nth(2)).toHaveText(/^Lör Fredagsrätt/);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-15-B fler rätter än dagar syns efter söndag och går att flytta", async ({ page }) => {
  const account = await createPlanned(["Ett", "Två", "Tre", "Fyra", "Fem", "Sex", "Sju", "Åtta"]);
  await openHome(page, account, "Tre");
  await expect(days(page).last()).toHaveText(/^Extra Åtta/);
  await move(page, "Extra", "Söndag");
  await expect(days(page).last()).toHaveText(/^Extra Sju/);
  expect(await savedDays(account)).toHaveLength(8);
});

test("BR-15-C, BR-15-A mitt i veckan läggs rätterna ut från i dag, och Rensa veckan med Ångra ger samma dagar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account);
  await expect(page.getByText("Fem dagar är kvar, onsdag till söndag.")).toBeVisible();
  await expect(page.getByText("2 vuxna och 5 middagar.")).toBeVisible();
  await goTo(page, "Hitta recept");
  await expect(page.getByText("5 av 5 valda")).toBeVisible();
  await expect(chosenDays(page)).toHaveText([/^Ons/, /^Tor/, /^Fre/, /^Lör/, /^Sön/]);
  await expect.poll(async () => (await savedDays(account)).map((dish) => dish[0])).toEqual(["3", "4", "5", "6", "7"]);
  const before = await savedDays(account);
  await openTab(page, "Hem");
  await expect(days(page)).toHaveCount(4);
  await press(page, "Ändra");
  await press(page, "Rensa veckan");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  await press(page, "Ångra");
  await expect(days(page)).toHaveCount(4);
  expect(await savedDays(account)).toEqual(before);
});

test("BR-15-C på lördagen är nästa vecka förvald, och fler mattyper än dagar stoppar inte den här", async ({ page }) => {
  await page.clock.setFixedTime(saturday);
  const account = await createAccountWithHousehold();
  await planWeek(account, { fisk: 2, vego: 2, nöt: 1 });
  await signIn(page, account, "");
  await goTo(page, "Planera veckan");
  await expectPlan(page, "Nästa vecka");
  await expect(page.getByText("Sju dagar att planera.")).toBeVisible();
  await press(page, "Den här veckan");
  await expect(page.getByText("Två dagar är kvar, lördag till söndag.")).toBeVisible();
  await goTo(page, "Hitta recept");
  await expect(page.getByText("2 av 2 valda")).toBeVisible();
  await expect(chosenDays(page)).toHaveText([/^Lör/, /^Sön/]);
});

test("BR-15-A nästa vecka läggs ut från måndag, och ett byte behåller dagen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planEveryWeek(account, { fisk: 1 });
  await signIn(page, account);
  await press(page, "Nästa vecka");
  await goTo(page, "Hitta recept");
  await expect(page.getByText("7 av 7 valda")).toBeVisible();
  const before = await chosenDays(page).allInnerTexts();
  await expect.poll(async () => (await savedDays(account)).length).toBe(7);
  const rows: { recipe: { tags: string[] } }[] = await (await callSupabase(`/rest/v1/week_recipes?select=recipe:recipes(tags)&week=eq.${nextWeek}&day=eq.1`, {}, account.token)).json();
  expect(rows[0]?.recipe.tags).toContain("fisk");
  const third = (before[2] ?? "").replace(/^Ons\s*/, "");
  await press(page, `Byt ${third}`);
  await expect(chosenDays(page).nth(2)).not.toHaveText(new RegExp(third));
  await expect(chosenDays(page).nth(2)).toHaveText(/^Ons /);
  const after = await chosenDays(page).allInnerTexts();
  expect(after.toSpliced(2, 1)).toEqual(before.toSpliced(2, 1));
});

test("BR-13-A arken på Hem ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  await openHome(page, await createPlanned());
  const expectToFit = async () => {
    await expectNoAxeErrors(page);
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    for (const target of await sheet(page).locator("a, button").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await page.setViewportSize({ width: 390, height: 844 });
  };
  await open(page, "Fre");
  await expect(page).toHaveScreenshot("dish.png");
  await expectToFit();
  await press(page, "Flytta till en annan dag");
  await expect(page).toHaveScreenshot("move.png");
  await expectToFit();
  await press(page, /^Lördag/);
  await expect(page.getByRole("status")).toHaveText("Rätten är flyttad");
  await expect(page).toHaveScreenshot("moved.png");
  await open(page, "Sön");
  await expect(sheet(page).getByRole("button", { name: /min, / })).toHaveCount(4);
  await expectToFit();
});

test("BR-7-A, BR-15-D Lista och Hem räknar bara rätter från i dag, och det som redan är köpt är fortfarande köpt", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  // Butter is 60 kr for 500 g and rice 28 kr for 1 kg.
  await chooseRecipe(account, "Måndagsrätt", ["400 g smör", "2 dl ris"]);
  await chooseRecipe(account, "Tisdagsrätt", ["500 g smör"]);
  await chooseRecipe(account, "Onsdagsrätt", ["300 g smör"]);
  await planWeek(account, { priceLevel: "budget", budget: 300 });
  await page.clock.setFixedTime(new Date(2020, 11, 28, 12));
  await signIn(page, account, "");
  await expect(page.getByRole("link", { name: "2 varor kvar att handla" })).toBeVisible();
  await openTab(page, "Lista");
  await expect(await openSum(page)).toContainText("Ca 92 kr kvar av budgeten");
  await expect(page.getByRole("checkbox")).toHaveCount(2);
  // The night goes by without a network.
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await context.setOffline(true);
  await page.close();
  const next = await context.newPage();
  await next.clock.setFixedTime(wednesday);
  await next.goto("");
  await expect(next.getByRole("link", { name: "60 kr 1 vara kvar att handla" })).toBeVisible();
  await context.setOffline(false);
  await openTab(next, "Lista");
  await expect(next.getByRole("checkbox")).toHaveCount(1);
  await expect(next.getByRole("banner")).toContainText("60 kr");
  // The budget is for the whole week.
  await expect(await openSum(next)).toContainText("Ca 92 kr kvar av budgeten");
  await next.clock.setFixedTime(new Date(2020, 11, 31, 12));
  await next.reload();
  await expect(next.getByText("Inga fler varor behövs den här veckan.")).toBeVisible();
});
