import { type Browser, expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn } from "./accounts";
import { call, chooseRecipe, nextWeek, thisWeek } from "./choose-recipe";
import { goTo, monday, title } from "./open-list";
import { showWholePage } from "./whole-page";
import { expectNoAxeErrors } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const summary = (page: Page) => page.locator("summary");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const recipe = (page: Page, name: string) => page.getByRole("main").getByRole("link", { name });
const openWeek = (page: Page) => page.goto(`vecka-${thisWeek}`);
const expectRecipes = async (page: Page, { shown, hidden = [] }: { shown: string[]; hidden?: string[] }) => {
  await openWeek(page);
  await button(page, "Visa alla recept").click();
  for (const name of shown) await expect(recipe(page, name)).toBeVisible();
  for (const name of hidden) await expect(recipe(page, name)).toHaveCount(0);
};
const openUsual = async (page: Page, account: Account) => {
  await signIn(page, account, "standardval");
  await expect(summary(page)).toContainText(/Inget uteslutet|jordnötter|oliver/i);
};
const openChoices = async (page: Page, account: Account) => {
  await openUsual(page, account);
  await summary(page).click();
};
/** The change shows before it is saved, so wait for the database too. */
const whenSaved = async (page: Page, change: () => Promise<unknown>) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rest/v1/exclusions") && ["POST", "DELETE"].includes(response.request().method()));
  await change();
  expect((await saved).ok()).toBe(true);
};
const pressAndSave = (page: Page, name: string) => whenSaved(page, () => button(page, name).click());
const dislike = async (page: Page, ware: string) => {
  await page.getByLabel("Gillar inte").fill(ware);
  await whenSaved(page, () => page.getByLabel("Gillar inte").press("Enter"));
};
const exclude = (account: Account, kind: "allergy" | "dislike", name: string) => call(account, "exclusions", { kind, name });
/** In Våra recept, but not in this week. */
const saveRecipe = async (account: Account, name: string, rows: string[]) => {
  await chooseRecipe(account, name, rows, { week: "2020-W01" });
};
/** Has nothing with peanuts. */
const createAccountWithAllergy = async () => {
  const account = await createAccountWithRecipes();
  await exclude(account, "allergy", "jordnötter");
  return account;
};
const refuse = (page: Page, table: string) => page.route(`**/rest/v1/${table}*`, (route) => route.fulfill({ status: 400 }));
const createAccountWithRecipes = async () => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, "Aaa ris", ["2 dl ris"]);
  await saveRecipe(account, "Aaa satay", ["2 dl ris", "2 msk jordnötssmör"]);
  await saveRecipe(account, "Aaa okänd", ["1 st drakfrukt"]);
  await saveRecipe(account, "Aaa svamp", ["250 g färska champinjoner"]);
  return account;
};
const expectToFit = async (page: Page) => {
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, a:visible, summary, input:visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
};

test("SYN-3-A en allergi döljer recept som har eller kan ha ingrediensen, och appen säger hur många som är osäkra", async ({ page }) => {
  await openChoices(page, await createAccountWithRecipes());
  await expectRecipes(page, { shown: ["Aaa ris", "Aaa satay", "Aaa okänd", "Aaa svamp"] });
  await expect(page.getByText(/recept är dol/)).toHaveCount(0);

  await page.goto("standardval");
  await summary(page).click();
  await pressAndSave(page, "Jordnötter");
  await expect(page.getByText("Läs alltid originalreceptet och förpackningen.")).toBeVisible();
  await expectRecipes(page, { shown: ["Aaa ris", "Aaa svamp"], hidden: ["Aaa satay", "Aaa okänd"] });
  await expect(page.getByText(/^\d+ recept är dolda, eftersom appen inte kan avgöra om de innehåller jordnötter\./)).toBeVisible();
  await expect(page.getByText("Läs alltid originalreceptet och förpackningen.")).toBeVisible();
});

test("SYN-3-A ett recept med en osäker rad räknas som dolt vid allergi", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, "Aaa ris", ["2 dl ris"]);
  await exclude(account, "allergy", "lupin");
  const hidden = page.getByText(/recept är dol/);
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  const before = Number.parseInt(await hidden.innerText(), 10);
  runSql(`update public.recipe_ingredients set original = 'obegripligt 5 x', status = 'unsure', item = null, amount = null, unit = null where recipe_id = (select r.id from public.recipes r join public.members m using (household_id) where m.user_id = '${account.id}')`);
  await page.reload();
  await expect(hidden).toContainText(new RegExp(`^${before + 1} recept`));
});

test("SYN-3-A ogillat döljer varan i alla böjningar men inte det som är okänt, och går att ta bort", async ({ page }) => {
  await openChoices(page, await createAccountWithRecipes());
  await dislike(page, "  Champinjon ");
  await expect(page.getByLabel("Gillar inte")).toHaveValue("");
  await expect(summary(page)).toContainText("Champinjon");
  await expectRecipes(page, { shown: ["Aaa okänd"], hidden: ["Aaa svamp"] });
  await expect(page.getByText(/recept är dol/)).toHaveCount(0);

  await page.goto("standardval");
  await summary(page).click();
  await pressAndSave(page, "Ta bort champinjon");
  await expect(page.getByLabel("Gillar inte")).toBeFocused();
  await expectRecipes(page, { shown: ["Aaa svamp"] });
});

test("SYN-3-A valen gäller alla veckor, BR-8 syns för den andra i hushållet, BR-8-C men inte för andra", async ({ page, browser }) => {
  const account = await createAccountWithRecipes();
  await exclude(account, "dislike", "oliver");
  await openChoices(page, account);
  await pressAndSave(page, "Jordnötter");
  await expect(summary(page)).toContainText("Jordnötter, oliver");
  await expectRecipes(page, { shown: ["Aaa ris"], hidden: ["Aaa satay"] });

  await openUsualOnAnotherPhone(browser, await createAccountInHouseholdOf(account), "Jordnötter, oliver");
  await openUsualOnAnotherPhone(browser, await createAccountWithHousehold(), "Inget uteslutet");
});

test("SYN-3-A en allergi som läggs till på en annan mobil gäller när appen visas igen på Välj recept", async ({ page }) => {
  const account = await createAccountWithRecipes();
  await openUsual(page, account);
  await expectRecipes(page, { shown: ["Aaa satay"] });
  await exclude(account, "allergy", "jordnötter");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(recipe(page, "Aaa satay")).toHaveCount(0);
});

async function openUsualOnAnotherPhone(browser: Browser, account: Account, excluded: string) {
  const phone = await browser.newPage();
  await openUsual(phone, account);
  await expect(summary(phone)).toContainText(excluded);
}

test("SYN-3-A Standardval varnar direkt när ett recept i den här eller nästa vecka utesluts, och leder till att byta det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa satay", ["2 msk jordnötssmör"]);
  await chooseRecipe(account, "Aaa okänd", ["1 st drakfrukt"], { week: nextWeek });
  await openChoices(page, account);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await pressAndSave(page, "Jordnötter");
  await expect(page.getByText("Vecka 53: Aaa satay innehåller jordnötter.")).toBeVisible();
  await expect(page.getByText("Vecka 1: Aaa okänd kan innehålla jordnötter.")).toBeVisible();
  await goTo(page, "Byt ut Aaa satay");
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  await expect(page.getByRole("alert")).toContainText("Aaa satay innehåller jordnötter. I receptet: 2 msk jordnötssmör");
  await button(page, "Ta bort Aaa satay").click();
  await expect(page.getByRole("contentinfo").getByRole("status")).toHaveText("0 av 7 valda");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(recipe(page, "Aaa satay")).toHaveCount(0);
});

test("SYN-3-A receptsidan säger varför receptet inte går att lägga i veckan", async ({ page }) => {
  await openUsual(page, await createAccountWithAllergy());
  await openTab(page, "Recept");
  await goTo(page, "Aaa satay");
  await expect(page.getByText("Går inte att lägga i veckan. Aaa satay innehåller jordnötter. I receptet: 2 msk jordnötssmör")).toBeVisible();
  await expect(button(page, "Lägg i veckan")).toHaveCount(0);
  await goTo(page, "Tillbaka till Våra recept");
  await goTo(page, "Aaa ris");
  await expect(button(page, "Lägg i veckan")).toBeEnabled();
});

test("SYN-3-A en allergi som inte gick att spara tas tillbaka och appen säger det, även på nästa skärm", async ({ page }) => {
  await openChoices(page, await createAccountWithRecipes());
  let answer = Promise.resolve();
  await page.route("**/rest/v1/exclusions*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await answer;
    return route.fulfill({ status: 400 });
  });
  await button(page, "Jordnötter").click();
  await expect(page.getByRole("alert")).toHaveText("Valet sparades inte. Kontrollera nätet och försök igen.");
  await expect(button(page, "Jordnötter")).toHaveAttribute("aria-pressed", "false");

  // Not until the person is on the next screen.
  const { promise, resolve } = Promise.withResolvers<void>();
  answer = promise;
  await button(page, "Jordnötter").click();
  await openTab(page, "Hem");
  await goTo(page, "Planera veckan");
  await goTo(page, "Hitta recept");
  resolve();
  await expect(page.getByRole("alert")).toHaveText("Ditt senaste val sparades inte. Försök igen under Planera eller Standardval.");
  // It is said once more where it can be tried again, and then no more.
  await openTab(page, "Hushåll");
  await goTo(page, "Standardval");
  await expect(page.getByRole("alert")).toHaveText("Valet sparades inte. Kontrollera nätet och försök igen.");
  await openTab(page, "Hem");
  await goTo(page, "Planera veckan");
  await goTo(page, "Hitta recept");
  await expect(page.getByText("av 7 valda")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("SYN-3-A snabba tryck på samma allergi slutar som i databasen, även när ett av dem inte sparas", async ({ page }) => {
  await openChoices(page, await createAccountWithAllergy());
  let requests = 0;
  await page.route("**/rest/v1/exclusions*", async (route) => {
    if (!["POST", "DELETE"].includes(route.request().method())) return route.continue();
    requests += 1;
    await new Promise((resolve) => setTimeout(resolve, 200));
    return requests === 1 ? route.fulfill({ status: 400 }) : route.continue();
  });
  for (let presses = 1; presses <= 3; presses += 1) await button(page, "Jordnötter").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect.poll(() => requests).toBe(3);
  await page.waitForLoadState("networkidle");
  await expect(button(page, "Jordnötter")).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(summary(page)).toContainText("Inget uteslutet");
});

test("SYN-3-A när uteslutningarna inte går att nå går det inte att välja recept", async ({ page }) => {
  await refuse(page, "exclusions");
  await signIn(page, await createAccountWithAllergy(), "standardval");
  await expect(page.getByRole("alert")).toHaveText("Vi når inte det ni har uteslutit. Kontrollera nätet och försök igen.");
  await openWeek(page);
  await expect(page.getByRole("alert")).toHaveText("Vi når inte veckan. Kontrollera nätet och försök igen.");
  await expect(page.getByRole("button", { name: /^Välj / }).first()).toBeDisabled();
});

test("SYN-3-A Standardval säger när den inte kan kontrollera recepten i veckan", async ({ page }) => {
  await refuse(page, "recipes");
  await openUsual(page, await createAccountWithAllergy());
  await expect(page.getByRole("alert")).toHaveText("Vi kunde inte kontrollera recepten i veckan mot det ni har uteslutit. Kontrollera nätet och försök igen.");
});

test("BR-13-A valen ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Kyckling satay med ris", ["2 msk jordnötssmör"]);
  await exclude(account, "allergy", "jordnötter");
  await exclude(account, "dislike", "koriander");
  await openChoices(page, account);
  await expect(page.getByRole("alert")).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await showWholePage(page);
  await expect(page).toHaveScreenshot("exclusions.png");
  await expectNoAxeErrors(page);
  await expectToFit(page);
});

test("BR-13-A varningen i Välj recept ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Kyckling satay med ris", ["2 msk jordnötssmör"]);
  await exclude(account, "allergy", "jordnötter");
  await openUsual(page, account);
  await openWeek(page);
  await expect(page.getByRole("alert")).toBeVisible();
  // Another test adds a shared recipe for a while.
  await expect(page).toHaveScreenshot("excluded-in-week.png", { mask: [page.getByText(/recept är dol/)] });
  await expectNoAxeErrors(page);
  await expectToFit(page);
});

test("BR-7 inköpslistan hämtas även när uteslutningarna inte går att nå", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ris", ["2 dl ris"]);
  await openUsual(page, account);
  await page.route("**/rest/v1/exclusions*", (route) => route.abort());
  await openWeek(page);
  await goTo(page, "Till inköpslistan");
  await expect(page.getByRole("checkbox", { name: /ris/i })).toBeVisible();
});
