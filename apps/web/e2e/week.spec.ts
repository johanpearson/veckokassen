import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { planWeek, suggestNothing } from "./choose-recipe";
import { callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn } from "./accounts";

type Account = Awaited<ReturnType<typeof createAccountWithHousehold>>;

// New Year's Day belongs to week 53. In the past, or the app would think that the session has expired.
const monday = new Date(2020, 11, 28, 12);
test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const ingredients = [{ original: "2 dl ris", status: "clear", item: "ris", amount: 2, unit: "dl" }];
const saveRecipe = async ({ token }: Account, recipe: { title: string; source_url?: string; ingredients?: object[] }) => {
  const id = randomUUID();
  const body = { minutes: 20, servings: 4, ingredients, ...recipe, ...(!recipe.source_url && { id, own_steps: null }) };
  const response = await callSupabase(`/rest/v1/rpc/${recipe.source_url ? "save_recipe" : "save_own_recipe"}`, { method: "POST", body: JSON.stringify(body) }, token);
  expect(response.ok).toBe(true);
  return id;
};
/** Without suggestions, and with every recipe in the list. */
const openWeek = async (page: Page, account: Account) => {
  await suggestNothing(account);
  await signIn(page, account);
  await page.getByRole("link", { name: "Hitta recept" }).click();
  await expect(page.getByText("av 7 valda")).toBeVisible();
  await press(page, "Visa alla recept");
};
const openWeekOnAnotherPhone = async (browser: Browser, account: Account) => {
  const page = await browser.newPage();
  await page.clock.setFixedTime(monday);
  await openWeek(page, account);
  return page;
};
const title = (page: Page) => page.getByRole("heading", { level: 1 });
const count = (page: Page) => page.getByRole("contentinfo").getByRole("status");
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const week = (page: Page) => page.getByRole("list", { name: "Valda recept" });
const link = (page: Page, name: string) => page.getByRole("main").getByRole("link", { name });
/** The change shows before it is saved, so wait for the database too. */
const pressAndSave = async (page: Page, name: string) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rest/v1/week_recipes") && response.request().method() !== "GET" && response.request().method() !== "OPTIONS");
  await press(page, name);
  expect((await saved).ok()).toBe(true);
};
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
const expectToFit = async (page: Page) => {
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
};

test("BR-2-B alla recept som går att föreslå visas, BR-11-D men inte ett med en osäker rad", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const title of ["Aaa eget", "Ööö eget"]) await saveRecipe(account, { title });
  await saveRecipe(account, { title: "Aaa importerat", source_url: "https://www.exempel.se/a" });
  const unsure = await saveRecipe(account, { title: "Aaa osäkert" });
  runSql(`update public.recipe_ingredients set original = 'obegripligt 5 x', status = 'unsure', item = null, amount = null, unit = null where recipe_id = '${unsure}'`);
  await openWeek(page, account);
  await expect(link(page, "Aaa eget")).toBeVisible();
  await expect(link(page, "Aaa importerat")).toBeVisible();
  await expect(link(page, "Köttbullar med potatismos och lingon")).toHaveCount(1);
  await expect(link(page, "Aaa osäkert")).toHaveCount(0);
  // By title it would be last, but the starter pack comes after the household's own.
  await expect(page.getByRole("main").locator("li h2").nth(2)).toHaveText("Ööö eget");
  // The starter pack has 71. Another test adds a shared recipe for a while.
  expect(await page.getByRole("main").getByRole("link").count()).toBeGreaterThanOrEqual(73);
});

test("BR-2-B ett recept markeras och avmarkeras, finns kvar efter omladdning och syns för den andra i hushållet, BR-8-C men inte för andra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  for (const name of ["Aaa ett", "Aaa två"]) await saveRecipe(account, { title: name });
  await openWeek(page, account);
  await expect(count(page)).toHaveText("0 av 7 valda");
  await pressAndSave(page, "Välj Aaa två");
  await pressAndSave(page, "Välj Aaa ett");
  await expect(count(page)).toHaveText("2 av 7 valda");
  const chosen = week(page).getByRole("listitem");
  await expect(chosen.nth(0)).toHaveText("Mån Aaa två");
  await expect(chosen.nth(1)).toHaveText("Tis Aaa ett");
  await expect(chosen.nth(2)).toHaveText("Ons Inget valt");
  await page.reload();
  await expect(count(page)).toHaveText("2 av 7 valda");
  await expect(chosen.nth(0)).toHaveText("Mån Aaa två");

  const family = await openWeekOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(count(family)).toHaveText("2 av 7 valda");
  await pressAndSave(family, "Ta bort Aaa två");
  await expect(count(family)).toHaveText("1 av 7 valda");
  await expect(family.getByRole("button", { name: "Välj Aaa två" })).toBeVisible();
  await page.reload();
  await expect(count(page)).toHaveText("1 av 7 valda");
  await expect(chosen.nth(0)).toHaveText("Mån Inget valt");
  await expect(chosen.nth(1)).toHaveText("Tis Aaa ett");

  const stranger = await openWeekOnAnotherPhone(browser, await createAccountWithHousehold());
  await expect(count(stranger)).toHaveText("0 av 7 valda");
});

test("BR-2-B valet syns direkt, och tas tillbaka om det inte gick att spara", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, { title: "Aaa ett" });
  await openWeek(page, account);
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    await answered;
    await route.abort();
  });
  await press(page, "Välj Aaa ett");
  await expect(count(page)).toHaveText("1 av 7 valda");
  await expect(week(page).getByRole("listitem").first()).toHaveText("Mån Aaa ett");
  await context.setOffline(true);
  answer();
  await expect(page.getByRole("alert")).toHaveText("Veckan ändrades inte. Kontrollera nätet och försök igen.", { timeout: 12_000 });
  await expect(count(page)).toHaveText("0 av 7 valda");
  await expect(week(page).getByRole("listitem").first()).toHaveText("Mån Inget valt");
  await expect(page.getByRole("button", { name: "Välj Aaa ett" })).toBeVisible();
});

test("BR-2-B ett recept som inte gick att ta bort ligger kvar på sin dag", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const name of ["Aaa ett", "Aaa två"]) await saveRecipe(account, { title: name });
  await openWeek(page, account);
  await pressAndSave(page, "Välj Aaa ett");
  await pressAndSave(page, "Välj Aaa två");
  await page.route("**/rest/v1/week_recipes*", (route) => route.fulfill({ status: 400 }));
  await press(page, "Ta bort Aaa ett");
  await expect(page.getByRole("alert")).toHaveText("Veckan ändrades inte. Kontrollera nätet och försök igen.");
  await expect(week(page).getByRole("listitem").first()).toHaveText("Mån Aaa ett");
});

test("BR-2-B ett val som sparades fast svaret försvann syns som valt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, { title: "Aaa ett" });
  await openWeek(page, account);
  let isLost = false;
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    isLost = true;
    await route.fulfill({ status: 400 });
  });
  await press(page, "Välj Aaa ett");
  await expect.poll(() => isLost).toBe(true);
  await expect(page.getByRole("button", { name: "Ta bort Aaa ett" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(count(page)).toHaveText("1 av 7 valda");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-2-B ett val som fortfarande sparas är kvar när man bytt vecka fram och tillbaka", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, { title: "Aaa ett" });
  await openWeek(page, account);
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await press(page, "Välj Aaa ett");
  await press(page, "Nästa vecka");
  await expect(title(page)).toHaveText("Vad blir det vecka 1?");
  await press(page, "Den här veckan");
  await expect(count(page)).toHaveText("1 av 7 valda");
});

test("BR-2-B appen som har legat öppen över söndagen visar den nya veckan", async ({ page }) => {
  await openWeek(page, await createAccountWithHousehold());
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  await page.clock.setFixedTime(new Date(2021, 0, 4, 8));
  await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  await expect(title(page)).toHaveText("Vad blir det vecka 1?");
  await expect(page.getByRole("button", { name: "Den här veckan" })).toHaveAttribute("aria-pressed", "true");
});

for (const [name, requests] of [
  ["BR-2-B när veckan inte går att nå säger appen det och går inte att ändra", /\/rest\/v1\/week_recipes/u],
  ["BR-5-C går bara de tidigare veckorna inte att hämta säger appen det också, i stället för att föreslå det ni nyss åt", /\/rest\/v1\/week_recipes\?.*week=in\./u],
] as const) {
  test(name, async ({ page }) => {
    const account = await createAccountWithHousehold();
    await page.route(requests, (route) => route.fulfill({ status: 500 }));
    await signIn(page, account);
    await page.getByRole("link", { name: "Hitta recept" }).click();
    await expect(page.getByRole("alert")).toHaveText("Vi når inte veckan. Kontrollera nätet och försök igen.", { timeout: 12_000 });
    await expect(page.getByRole("button", { name: /^Välj / }).first()).toBeDisabled();
    await expectNoAxeErrors(page);
    await page.unroute(requests);
    await press(page, "Försök igen");
    await expect(count(page)).toHaveText("7 av 7 valda");
  });
}

test("BR-2-B ett åttonde recept får inte plats", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (let index = 1; index <= 8; index += 1) await saveRecipe(account, { title: `Aaa ${index}` });
  await openWeek(page, account);
  for (let index = 1; index <= 7; index += 1) await press(page, `Välj Aaa ${index}`);
  await expect(count(page)).toHaveText("7 av 7 valda");
  await press(page, "Välj Aaa 8");
  await expect(page.getByRole("alert")).toHaveText("Veckan är full. Ta bort ett recept först.");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await press(page, "Ta bort Aaa 1");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await press(page, "Välj Aaa 8");
  await expect(count(page)).toHaveText("7 av 7 valda");
});

test("BR-2-B receptet öppnas, läggs i veckan där och bakåt leder till samma plats i listan", async ({ page }) => {
  const account = await createAccountWithHousehold();
  // The starter pack comes after it, so these are what make the list long above it.
  for (const title of [...Array.from({ length: 8 }, (_, index) => `Aaa ${index}`), "Pppaj"]) await saveRecipe(account, { title });
  await openWeek(page, account);
  await link(page, "Pppaj").scrollIntoViewIfNeeded();
  const place = await page.evaluate(() => window.scrollY);
  expect(place).toBeGreaterThan(300);
  await link(page, "Pppaj").click();
  await expect(title(page)).toHaveText("Pppaj");
  await pressAndSave(page, "Lägg i veckan");
  await expect(page.getByText("Ligger i vecka 53.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ta bort ur veckan" })).toBeFocused();
  await expectNoAxeErrors(page);
  // Someone else can have changed the week, so a failed load says so, and the next one that works takes it back.
  await page.route("**/rest/v1/week_recipes*", (route) => route.fulfill({ status: 400 }));
  await page.getByRole("link", { name: "Tillbaka till veckans recept" }).click();
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  await expect(page.getByRole("alert")).toHaveText("Vi når inte veckan. Kontrollera nätet och försök igen.");
  await expect(count(page)).toHaveText("1 av 7 valda");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(place);
  await page.unroute("**/rest/v1/week_recipes*");

  await link(page, "Pppaj").click();
  await expect(page.getByText("Ligger i vecka 53.")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await pressAndSave(page, "Ta bort ur veckan");
  await expect(page.getByRole("button", { name: "Lägg i veckan" })).toBeVisible();
  // An own recipe is changed and removed from here too, without leaving the week.
  await page.getByRole("link", { name: "Ändra receptet" }).click();
  await page.getByLabel("Titel").fill("Pppaj med ost");
  await press(page, "Spara i Våra recept");
  await expect(title(page)).toHaveText("Pppaj med ost");
  await press(page, "Lägg i veckan");
  await expect(page.getByText("Ligger i vecka 53.")).toBeVisible();
  await press(page, "Ta bort receptet");
  await press(page, "Ta bort");
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  await expect(count(page)).toHaveText("0 av 7 valda");
  await expect(link(page, "Pppaj med ost")).toHaveCount(0);
  await page.getByRole("link", { name: "Planera", exact: true }).click();
  await expect(title(page)).toHaveText("Planera veckan");
});

test("BR-2-B från Våra recept läggs receptet i den här veckan", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, { title: "Aaa ett" });
  await signIn(page, account);
  await openTab(page, "Recept");
  await page.getByRole("link", { name: "Aaa ett" }).click();
  await pressAndSave(page, "Lägg i veckan");
  await expect(page.getByText("Ligger i vecka 53.")).toBeVisible();
  await page.getByRole("link", { name: "Tillbaka till Våra recept" }).click();
  await openTab(page, "Hem");
  await press(page, "Ändra");
  await page.getByRole("link", { name: "Byt recept" }).click();
  await expect(count(page)).toHaveText("1 av 7 valda");
});

test("BR-2-B den här och nästa vecka har var sitt val, även runt nyår", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, { title: "Aaa ett" });
  await openWeek(page, account);
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  await expect(page.getByRole("button", { name: "Den här veckan" })).toHaveAttribute("aria-pressed", "true");
  await press(page, "Nästa vecka");
  await expect(title(page)).toHaveText("Vad blir det vecka 1?");
  await expect(count(page)).toHaveText("0 av 7 valda");
  await press(page, "Visa alla recept");
  await pressAndSave(page, "Välj Aaa ett");
  await page.reload();
  await expect(title(page)).toHaveText("Vad blir det vecka 1?");
  await expect(count(page)).toHaveText("1 av 7 valda");
  await press(page, "Den här veckan");
  await expect(count(page)).toHaveText("0 av 7 valda");
  // The week is not a step of its own.
  await page.evaluate(() => void setTimeout(() => history.back()));
  await expect(title(page)).toHaveText("Planera veckan");
});

test("BR-2-B en gammal adress visar den här veckan", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.goto("vecka-2020-W30");
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  await expect(page.getByRole("button", { name: "Den här veckan" })).toHaveAttribute("aria-pressed", "true");
});

test("BR-6-C varje recept visar sitt pris, räknat på mängden som går åt för dem som äter, och säger när det inte är hela priset", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const save = (title: string, rows: { item: string; amount: number | null; unit: string | null }[]) => saveRecipe(account, { title, ingredients: rows.map((row) => ({ original: row.item, status: "clear", ...row })) });
  // Two of four portions: half a package of butter and nothing for the salt.
  await save("Aaa hel", [{ item: "smör", amount: 500, unit: "g" }, { item: "salt", amount: null, unit: null }]);
  await save("Aab delvis", [{ item: "smör", amount: 500, unit: "g" }, { item: "drakfrukt", amount: 1, unit: "st" }]);
  await save("Aac okänd", [{ item: "drakfrukt", amount: 1, unit: "st" }]);
  await openWeek(page, account);
  await expect(link(page, "Aaa hel")).toContainText(/20 min, ca 15 kr\/portion, 958\skcal\/portion, Eget recept$/);
  await expect(link(page, "Aab delvis")).toContainText(/20 min, ca 15 kr\/portion och 1 vara utan pris, Eget recept$/);
  await expect(link(page, "Aac okänd")).toContainText(/20 min, 1 vara utan pris, Eget recept$/);
  await link(page, "Aab delvis").click();
  await expect(page.getByText("Vecka 53, för 2 vuxna: 2 portioner, ca 15 kr/portion och 1 vara utan pris.")).toBeVisible();
});

test("BR-4-A förslagen visar kcal per portion, samma som på receptet, och BR-4-B utan näring går receptet att välja som förut", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const title = "Superlångtreceptnamnutanmellanslagsominteryms med ris";
  await saveRecipe(account, { title, ingredients: [{ original: "400 g ris", status: "clear", item: "ris", amount: 400, unit: "g" }] });
  await saveRecipe(account, { title: "Aab okänd", ingredients: [{ original: "1 st drakfrukt", status: "clear", item: "drakfrukt", amount: 1, unit: "st" }] });
  await openWeek(page, account);
  await expect(link(page, title)).toContainText(/20 min, ca \d+ kr\/portion, 352\skcal\/portion, Eget recept$/);
  await expect(link(page, "Aab okänd")).toContainText(/20 min, 1 vara utan pris, Eget recept$/);
  await expect(page.getByRole("link", { name: "Näringsvärden från Livsmedelsverket" })).toBeVisible();
  await expect(page.getByText("Appen har räknat ut värdena från ingredienserna.")).toBeVisible();
  await expectNoAxeErrors(page);
  await expectToFit(page);
  const text = link(page, title).getByText("352 kcal/portion");
  expect(await text.evaluate(({ parentElement }) => parentElement!.scrollWidth - parentElement!.clientWidth)).toBe(0);
  await pressAndSave(page, "Välj Aab okänd");
  await expect(count(page)).toHaveText("1 av 7 valda");
  await link(page, title).click();
  await expect(page.getByRole("definition").first()).toHaveText("352 kcal");
});

test("BR-11-C källan står på raden, både bland de valda recepten och bland de andra, och ett långt sajtnamn håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, { title: "Aaa från nätet", source_url: "https://www.exempel.se/a" });
  await saveRecipe(account, { title: "Aab långt namn", source_url: `https://${"recept".repeat(10)}.exempel.se/b` });
  await saveRecipe(account, { title: "Aac eget" });
  const rows = [/^Aaa från nätet.*, exempel\.se$/, /^Aab långt namn.*, (recept){10}\.exempel\.se$/, /^Aac eget.*, Eget recept$/, /^Köttbullar.*, Veckokassen$/];
  await openWeek(page, account);
  for (const row of rows) await expect(page.getByRole("main").getByRole("link").filter({ hasText: row }).first()).toBeVisible();
  for (const name of ["Aaa från nätet", "Aab långt namn", "Aac eget", "Köttbullar med potatismos och lingon"]) await pressAndSave(page, `Välj ${name}`);
  await page.reload();
  // The first list is the week, the one below it the other recipes.
  await expect(page.getByRole("main").locator(".choose-list").first().getByRole("link")).toHaveText(rows);
  await expectNoAxeErrors(page);
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(page).toHaveScreenshot("sources.png");
  await expectToFit(page);
  // The name breaks inside its own column instead of running under the button.
  const text = link(page, "Aab långt namn").getByText(/exempel\.se$/);
  expect(await text.evaluate(({ parentElement }) => parentElement!.scrollWidth - parentElement!.clientWidth)).toBe(0);
});

test("BR-13-A Välj recept ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { fisk: 2, vego: 2, nöt: 1 });
  await signIn(page, account);
  // The week shows before it is saved, and until then its recipes cannot be changed.
  const saved = page.waitForResponse((response) => response.url().endsWith("/rpc/change_week") && response.request().method() === "POST");
  await page.getByRole("link", { name: "Hitta recept" }).click();
  await expect(count(page)).toHaveText("7 av 7 valda");
  await (await saved).finished();
  await page.getByRole("button", { name: /^Ta bort / }).nth(6).click();
  await expect(count(page)).toHaveText("6 av 7 valda");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot("week.png");
  await expectNoAxeErrors(page);
  await expectToFit(page);
  for (const target of await page.locator("button:visible, a:visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  // The week stays in sight further down in the list.
  await page.evaluate(() => window.scrollTo(0, 2000));
  await expect(week(page)).toBeInViewport({ ratio: 1 });
  await expect(count(page)).toBeInViewport({ ratio: 1 });
});
