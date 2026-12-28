import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, signIn } from "./accounts";
import { call, chooseRecipe, nextWeek, planWeek, suggestNothing, thisWeek } from "./choose-recipe";
import { goToRecipes } from "./list-sheets";
import { goTo, monday, title } from "./open-list";
import { expectPlan, openChoices } from "./plan-screen";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const count = (page: Page) => page.getByRole("contentinfo").getByRole("status");
const typeCounts = (page: Page) => page.getByRole("main").getByRole("status").first();
const titles = (page: Page) => page.getByRole("main").locator("li h2");
const chosen = (page: Page) => page.getByRole("list", { name: "Valda recept" }).getByRole("listitem");
const pressAndSave = async (page: Page, name: string) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_week_plan") && response.request().method() === "POST");
  await press(page, name);
  expect((await saved).ok()).toBe(true);
};
const isChosen = (page: Page, name: string) => expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
const openSuggestions = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(titles(page).first()).toBeVisible();
};
const openSuggestionsOnAnotherPhone = async (browser: Browser, account: Account) => {
  const page = await browser.newPage();
  await page.clock.setFixedTime(monday);
  await openSuggestions(page, account);
  return page;
};
/** One of the days is taken, so the app does not fill the others. */
const openWithEveryRecipe = async (page: Page, account: Account) => {
  await chooseRecipe(account, "Aaa ris", ["2 dl ris"]);
  await openSuggestions(page, account);
  await press(page, "Visa alla recept");
};
/** What the database has. */
const savedWeek = async ({ token }: Account, week = thisWeek): Promise<string[]> => {
  const rows: { recipe_id: string }[] = await (await callSupabase(`/rest/v1/week_recipes?week=eq.${week}&select=recipe_id`, {}, token)).json();
  return rows.map(({ recipe_id: id }) => id).toSorted();
};
/** The suggestions are there, but nothing is chosen. */
const expectNothingPlanned = async (page: Page, account: Account, week = thisWeek) => {
  await expect(titles(page)).toHaveCount(10);
  await page.waitForLoadState("networkidle");
  await expect(count(page)).toHaveText("0 av 7 valda");
  expect(await savedWeek(account, week)).toEqual([]);
};
/** Something that is not in the starter pack, without choosing it for the week. */
const saveRecipe = async (account: Account, name: string, tags: string[]) => {
  const ingredients = [{ original: "2 dl ris", status: "clear", item: "ris", amount: 2, unit: "dl" }];
  await call(account, "rpc/save_own_recipe", { id: randomUUID(), title: name, minutes: 20, servings: 2, own_steps: null, ingredients, tags });
};
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
const expectToFit = async (page: Page) => {
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, a:visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
};

test("BR-1-B, BR-2-A fisk 2 gånger och Hitta recept ger en markerad vecka med 2 fiskrätter och 10 till 15 förslag", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account);
  await openChoices(page);
  await isChosen(page, "Fisk Fritt");
  await pressAndSave(page, "Fisk 2");
  await isChosen(page, "Fisk 2");
  await goTo(page, "Hitta recept");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(typeCounts(page)).toHaveText("Fisk 2 av 2");
  await expect(titles(page)).toHaveCount(10);
  await expect(page.getByRole("button", { name: /^Ta bort / })).toHaveCount(7);
  await expect(page.getByRole("button", { name: /^Välj / })).toHaveCount(3);
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);

  // The days are the same after a reload and for the family, and nothing more is added.
  const days = await chosen(page).allInnerTexts();
  const suggestions = await titles(page).allInnerTexts();
  await page.reload();
  await expect(titles(page)).toHaveText(suggestions);
  await expect(chosen(page)).toHaveText(days);
  const family = await openSuggestionsOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(count(family)).toHaveText("7 av 7 valda");
  await expect(chosen(family)).toHaveText(days);
});

test("BR-1-B varje mattyp går att ställa in, finns kvar efter omladdning, bara den veckan", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await openChoices(page);
  const choices = ["Fisk 1", "Vego 2", "Kyckling 0", "Nöt 3"];
  for (const choice of [...choices, "Fläsk 1", "Fläsk Fritt"]) await pressAndSave(page, choice);
  await page.reload();
  await expect(page.getByText("Gånger i veckan: fisk 1, vego 2, kyckling 0, nöt 3.")).toBeVisible();
  await openChoices(page);
  for (const choice of [...choices, "Fläsk Fritt"]) await isChosen(page, choice);
  await press(page, "Nästa vecka");
  await expect(page.getByText("2 vuxna och 7 middagar.")).toBeVisible();
});

test("BR-12-A hjärtmärkta recept får förtur, så att tre av dem är med i veckan av 74 recept", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const names = ["Aaa ett", "Aaa två", "Aaa tre"];
  // A new recipe gets a heart.
  for (const name of names) await saveRecipe(account, name, ["vego"]);
  await openSuggestions(page, account);
  for (const name of names) await expect(page.getByRole("button", { name: `Ta bort ${name}` })).toBeVisible();
});

test("BR-1-B den som ändrar veckan ser avvikelsen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const name of ["Aaa ett", "Aaa två", "Aaa tre"]) await saveRecipe(account, name, ["fisk"]);
  await planWeek(account, { fisk: 2, vego: 0 });
  await openWithEveryRecipe(page, account);
  for (const name of ["Aaa ett", "Aaa två"]) await press(page, `Välj ${name}`);
  await expect(typeCounts(page)).toHaveText("Fisk 2 av 2Vego 1 av 0");
  await expect(typeCounts(page).locator("strong")).toHaveText("Vego 1 av 0");
  await press(page, "Ta bort Aaa ris");
  await expect(typeCounts(page).locator("strong")).toHaveCount(0);
  await press(page, "Välj Aaa tre");
  await expect(typeCounts(page).locator("strong")).toHaveText("Fisk 3 av 2");
});

test("BR-2-A ett recept som redan ligger i veckan rörs inte, och går att byta mot en ny vecka", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa eget", ["2 dl ris"]);
  await planWeek(account, { fisk: 2 });
  await openSuggestions(page, account);
  await expect(count(page)).toHaveText("1 av 7 valda");
  await expect(titles(page).first()).toHaveText("Aaa eget");
  await expect(titles(page)).toHaveCount(10);
  await expect(typeCounts(page).locator("strong")).toHaveText("Fisk 0 av 2");

  await press(page, "Föreslå en ny vecka");
  await press(page, "Behåll veckan");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(count(page)).toHaveText("1 av 7 valda");
  await press(page, "Föreslå en ny vecka");
  await page.getByRole("dialog").getByRole("button", { name: "Föreslå en ny vecka" }).click();
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(typeCounts(page)).toHaveText("Fisk 2 av 2");
  await expect(titles(page)).toHaveCount(10);
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);
  const days = await chosen(page).allInnerTexts();
  await page.reload();
  await expect(chosen(page)).toHaveText(days);
});

test("BR-1-B nya val ändrar inte en vecka som redan är fylld, men avvikelsen syns och en ny vecka följer dem", async ({ page }) => {
  await openSuggestions(page, await createAccountWithHousehold());
  await expect(count(page)).toHaveText("7 av 7 valda");
  const days = await chosen(page).allInnerTexts();
  await goTo(page, "Planera");
  await openChoices(page);
  await pressAndSave(page, "Vego 3");
  await pressAndSave(page, "Fisk 0");
  await goTo(page, "Hitta recept");
  await expect(chosen(page)).toHaveText(days);
  await expect(typeCounts(page).locator("strong").first()).toBeVisible();
  await press(page, "Föreslå en ny vecka");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoAxeErrors(page);
  await page.getByRole("dialog").getByRole("button", { name: "Föreslå en ny vecka" }).click();
  await expect(typeCounts(page)).toHaveText("Fisk 0 av 0Vego 3 av 3");
});

test("SYN-5-C ett förslag säger vilken vara det använder resten av, och texten ändras när veckan ändras", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { dinners: 2 });
  // A package is 2 dl.
  for (const name of ["Aaa ett", "Aaa två"]) await chooseRecipe(account, name, ["1 dl crème fraiche"]);
  await openSuggestions(page, account);
  const second = page.getByRole("main").getByRole("listitem").filter({ hasText: "Aaa två" });
  await expect(second.getByText("Använder resten av crème fraichen")).toBeVisible();
  await expectNoAxeErrors(page);
  await expectToFit(page);
  await press(page, "Ta bort Aaa ett");
  await expect(count(page)).toHaveText("1 av 2 valda");
  await expect(second.getByText(/Använder resten/)).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("listitem").filter({ hasText: "Aaa ett" }).getByText("Använder resten av crème fraichen")).toBeVisible();
});

test("BR-2-A den som tömmer veckan får den inte ifylld igen förrän nästa gång", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { dinners: 1 });
  await openSuggestions(page, account);
  await expect(count(page)).toHaveText("1 av 1 valda");
  await expect.poll(async () => (await savedWeek(account)).length).toBe(1);
  const suggestions = await titles(page).allInnerTexts();
  await page.getByRole("button", { name: /^Ta bort / }).click();
  await expect.poll(async () => (await savedWeek(account)).length).toBe(0);
  await page.getByRole("main").getByRole("link", { name: suggestions[1] ?? "" }).click();
  await expect(page.getByRole("button", { name: "Lägg i veckan" })).toBeVisible();
  await goTo(page, "Tillbaka till veckans recept");
  await expect(titles(page)).toHaveText(suggestions);
  await expect(count(page)).toHaveText("0 av 1 valda");
  await goTo(page, "Planera");
  await goTo(page, "Hitta recept");
  await expect(count(page)).toHaveText("1 av 1 valda");
});

test("BR-2-F Välj recept på inköpslistan visar förslag men planerar inte veckan, förrän någon trycker på Hitta recept", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account, `vecka-${thisWeek}/inkopslista`);
  await goToRecipes(page);
  await expectNothingPlanned(page, account);

  await goTo(page, "Planera");
  await goTo(page, "Hitta recept");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);
});

test("BR-2-F den som går till listan innan förslagen har kommit får inte veckan ifylld senare", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account);
  await page.route("**/rest/v1/recipes*", () => {});
  await goTo(page, "Hitta recept");
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  await page.getByRole("navigation").getByRole("link", { name: "Lista" }).click();
  await page.unroute("**/rest/v1/recipes*");
  await goToRecipes(page);
  await expectNothingPlanned(page, account);
});

test("BR-2-A två mobiler som öppnar en tom vecka samtidigt fyller den inte dubbelt", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const family = await createAccountInHouseholdOf(account);
  await Promise.all([openSuggestions(page, account), openSuggestionsOnAnotherPhone(browser, family)]);
  await expect(count(page)).toHaveText("7 av 7 valda");
  await page.waitForLoadState("networkidle");
  expect(await savedWeek(account)).toHaveLength(7);
});

test("BR-2-A det som låg i förra veckan föreslås inte igen, BR-2-F att titta på nästa vecka planerar den inte, BR-1-A men den får ett eget förslag", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openSuggestions(page, account);
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);
  await press(page, "Nästa vecka");
  await expect(title(page)).toHaveText("Vad blir det vecka 1?");
  await expectNothingPlanned(page, account, nextWeek);
  await press(page, "Föreslå en ny vecka");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect.poll(async () => (await savedWeek(account, nextWeek)).length).toBe(7);
  const last = await savedWeek(account);
  expect((await savedWeek(account, nextWeek)).filter((id) => last.includes(id))).toEqual([]);
});

test("BR-5-C med budget väljs inte det billigaste om ni åt det för fyra veckor sedan, men väl efter fem", async ({ page, browser }) => {
  for (const { eaten, expected } of [{ eaten: "2020-W49", expected: "Dyrare ris" }, { eaten: "2020-W48", expected: "Billigt ris" }]) {
    const account = await createAccountWithHousehold();
    const saveRice = async (name: string, amount: number) => {
      const id = randomUUID();
      const ingredients = [{ original: `${amount} dl ris`, status: "clear", item: "ris", amount, unit: "dl" }];
      await call(account, "rpc/save_own_recipe", { id, title: name, minutes: 20, servings: 2, own_steps: null, ingredients, tags: ["vego"] });
      return id;
    };
    await saveRice("Dyrare ris", 4);
    await call(account, "week_recipes", { week: eaten, recipe_id: await saveRice("Billigt ris", 1) });
    await planWeek(account, { dinners: 1, priceLevel: "budget" });
    const phone = expected === "Dyrare ris" ? page : await browser.newPage();
    await phone.clock.setFixedTime(monday);
    await openSuggestions(phone, account);
    await expect(count(phone)).toHaveText("1 av 1 valda");
    await expect(titles(phone).first()).toHaveText(expected);
  }
});

test("BR-2-A en vecka som inte gick att spara tas tillbaka och appen säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await page.route("**/rpc/change_week", (route) => route.fulfill({ status: 400 }));
  await openSuggestions(page, account);
  await expect(page.getByRole("alert")).toHaveText("Veckan ändrades inte. Kontrollera nätet och försök igen.");
  await expect(count(page)).toHaveText("0 av 7 valda");
  await page.unroute("**/rpc/change_week");
  await press(page, "Föreslå en ny vecka");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);
});

test("BR-2-D när ingen vecka följer valen säger appen vad som begränsar mest, och knappen lättar på det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await suggestNothing(account);
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByText("Inga recept passar ihop till en vecka som följer era val.")).toBeVisible();
  const explanation = page.getByText(/^Valet ".+ 3 gånger" begränsar mest\. Om ni låter .+ vara fritt passar \d+ recept\.$/);
  await expect(explanation).toBeVisible();
  await expect(count(page)).toHaveText("0 av 7 valda");
  await expect(page.getByRole("button", { name: "Föreslå en ny vecka" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Näringsvärden från Livsmedelsverket" })).toHaveCount(0);
  // The number follows the starter pack, and another test adds a shared recipe for a while.
  await explanation.evaluate((element) => (element.textContent = element.textContent?.replace(/\d+ recept/, "70 recept") ?? null));
  await expect(page).toHaveScreenshot("no-week.png");
  await expectNoAxeErrors(page);
  await expectToFit(page);

  await page.getByRole("button", { name: /^Låt .+ vara fritt$/ }).click();
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(titles(page)).toHaveCount(10);
  await expect(typeCounts(page)).toHaveText(/^\S+ 3 av 3\S+ 3 av 3$/);
  await expect(explanation).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Förslag" })).toBeFocused();
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);
  await page.reload();
  await expect(typeCounts(page)).toHaveText(/^\S+ 3 av 3\S+ 3 av 3$/);
});

test("BR-2-D den andra knappen går till valen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await suggestNothing(account);
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await goTo(page, "Ändra valen");
  await expectPlan(page, "Den här veckan");
  await openChoices(page);
  await pressAndSave(page, "Kyckling Fritt");
  await goTo(page, "Hitta recept");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(typeCounts(page)).toHaveText("Fisk 3 av 3Vego 3 av 3");
});

test("BR-2-D lättar på något ni ogillar, men aldrig på en allergi", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await call(account, "exclusions", { kind: "allergy", name: "mjölk" });
  await call(account, "exclusions", { kind: "dislike", name: "lök" });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByText(/^Bortsett från allergierna begränsar valet "Gillar inte lök" mest\. Om ni tillåter lök passar \d+ recept\. Det ni inte gillar gäller alla veckor\.$/)).toBeVisible();
  await expectNoAxeErrors(page);
  await press(page, "Tillåt lök");
  await expect(page.getByRole("button", { name: "Tillåt lök" })).toHaveCount(0);
  await expect(count(page)).toHaveText("7 av 7 valda");
  const left: { name: string }[] = await (await callSupabase("/rest/v1/exclusions?select=name", {}, account.token)).json();
  expect(left).toEqual([{ name: "mjölk" }]);
});

test("BR-2-D ett val som inte gick att spara ändras inte och appen säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await suggestNothing(account);
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await page.route("**/rpc/change_week_plan", (route) => route.fulfill({ status: 400 }));
  const button = page.getByRole("button", { name: /^Låt .+ vara fritt$/ });
  await button.click();
  await expect(page.getByRole("alert")).toHaveText("Valet sparades inte. Kontrollera nätet och försök igen.");
  await expect(count(page)).toHaveText("0 av 7 valda");
  await page.unroute("**/rpc/change_week_plan");
  await button.click();
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-2-A räcker recepten till veckan men inte till 10 förslag säger appen hur många som passar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await call(account, "exclusions", { kind: "allergy", name: "mjölk" });
  await openSuggestions(page, account);
  await expect(page.getByText(/^Bara [789] recept följer era val\.$/)).toBeVisible();
  await expect(page.getByText("Bortsett från allergierna finns det inget val att lätta på.")).toBeVisible();
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(page.getByRole("link", { name: "Ändra valen" })).toBeVisible();
  await expectNoAxeErrors(page);
});
