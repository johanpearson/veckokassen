import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { askReceptApi } from "../../../supabase/functions/fraga-receptapi/ask-receptapi";
import { databaseFor } from "../../../supabase/functions/fraga-receptapi/database";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, signIn } from "./accounts";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { goTo, monday } from "./open-list";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const attribution = "Data från ReceptAPI – receptapi.se";
const titles = (page: Page) => page.getByRole("main").locator("li h2");
const count = (page: Page) => page.getByRole("contentinfo").getByRole("status");
const cors = { "access-control-allow-origin": "*" };

/** What else a search finds, since a week has at most two dinners with the same main ware. */
const others: Record<string, string> = { lax: "torsk", kyckling: "kalkonfilé", nötfärs: "högrev", fläskfilé: "bacon" };
/** Half of the recipes have the ware that was searched for. The vegetarian ones have only what they all have. */
function wareIn(slug: string): string[] {
  const [searched = "", place] = slug.split(" ");
  const ware = Number(place) % 2 === 0 ? searched : others[searched];
  return ware && searched !== "vegetariskt" ? [`400 g ${ware}`] : [];
}

/** Made up, with the same fields as https://receptapi.se/openapi.json. Every search gives its own recipes, with the ware in them. */
function receptApi({ url }: Request): Response {
  const { pathname, searchParams } = new URL(url);
  const recipe = (slug: string) => ({
    slug, title: `Nätets ${slug}`, total_minutes: 35, servings: 4, tags: [], allergens: slug.endsWith("0") ? ["lupin"] : [], source: { url: `https://www.exempel.se/${slug}` },
    ingredients: ["2\u00a0dl ris", "1 st rödlök", ...wareIn(slug)].map((raw_text, index) => ({ position: index, raw_text })),
  });
  const [, slug] = /\/recipes\/(.+)$/.exec(decodeURIComponent(pathname)) ?? [];
  const words = [...searchParams.values()][1];
  return Response.json({ data: slug ? recipe(slug) : Array.from({ length: 6 }, (_, index) => recipe(`${words} ${index}`)) });
}

/** The function itself, with the household's database. Only what all tests share is made up: that the source is on, and ReceptAPI. */
const askAs = async (account: Account, body: string) => {
  const { VITE_SUPABASE_URL: supabaseUrl, VITE_SUPABASE_KEY: apikey = "" } = process.env;
  const request = new Request("https://projekt.example", { method: "POST", body, headers: { apikey, authorization: `Bearer ${account.token}` } });
  return askReceptApi(request, {
    accessOf: async () => "member",
    databaseFor: (caller) => ({ ...databaseFor(caller, supabaseUrl), claim: async () => "free", release: async () => {} }),
    key: "hemlig-nyckel",
    fetch: async (question) => receptApi(question),
    pause: async () => {},
    random: () => 0,
  });
};

/** Returns the questions to the function. */
async function turnOn(page: Page, answer: (body: string) => Promise<object>, status = "free") {
  const asked: string[] = [];
  await page.route("**/rpc/receptapi_status", (route) => route.fulfill({ json: status, headers: cors }));
  await page.route("**/functions/v1/fraga-receptapi", async (route) => {
    const body = route.request().postData();
    if (body) asked.push(body);
    await route.fulfill({ json: body ? await answer(body) : {}, headers: { ...cors, "access-control-allow-headers": "*" } });
  });
  return asked;
}
const answerFor = (account: Account) => async (body: string) => (await askAs(account, body)).json();
const openSuggestions = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(titles(page).first()).toBeVisible();
};
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("BR-11-A, BR-2-A räcker recepten från nätet kommer inget förslag ur startpaketet, och de fungerar i veckan, på receptsidan och på listan utan nät", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  const asked = await turnOn(page, answerFor(account));
  await openSuggestions(page, account);
  await expect(titles(page)).toHaveCount(12);
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(titles(page).filter({ hasText: "Nätets" })).toHaveCount(12);
  await expect(page.getByRole("link", { name: attribution })).toHaveAttribute("href", "https://receptapi.se");
  expect(asked).toHaveLength(1);
  await expectNoAxeErrors(page);

  await titles(page).filter({ hasText: "Nätets" }).first().click();
  await expect(page.getByRole("link", { name: "Läs stegen på exempel.se" })).toHaveAttribute("href", /^https:\/\/www\.exempel\.se\//);
  await expect(page.getByRole("link", { name: attribution })).toBeVisible();
  await expect(page.getByText("35 min, 4 portioner, från exempel.se")).toBeVisible();
  await expectNoAxeErrors(page);

  await goTo(page, "Tillbaka till veckans recept");
  await goTo(page, "Till inköpslistan");
  const onion = page.getByRole("listitem").filter({ hasText: /rödlök/i }).first();
  await expect(onion).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText("Du är utan nät.")).toBeVisible();
  await expect(onion).toBeVisible();
  await expect(page.getByRole("link", { name: attribution })).toBeVisible();
  await expectNoAxeErrors(page);
});

test("BR-11-A ett recept från nätet hamnar i Våra recept först när någon ger det ett hjärta", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await turnOn(page, answerFor(account));
  await openSuggestions(page, account);
  const { length } = await (await callSupabase("/rest/v1/saved_recipes?select=recipe_id", {}, account.token)).json();
  expect(length).toBe(0);
  await titles(page).filter({ hasText: "Nätets" }).first().click();
  await page.getByRole("button", { name: "Spara i Våra recept" }).click();
  await expect(page.getByText("Sparat i Våra recept.")).toBeAttached();
  await page.goto("vara-recept");
  await expect(titles(page)).toHaveText([/^Nätets/]);
  await expect(page.getByRole("link", { name: attribution })).toBeVisible();
});

test("BR-11-A en vecka som redan har recept hämtar inget, och samma recept hämtas inte två gånger", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const asked = await turnOn(page, answerFor(account));
  await chooseRecipe(account, "Aaa eget", ["2 dl ris"]);
  await openSuggestions(page, account);
  await expect(count(page)).toHaveText("1 av 7 valda");
  expect(asked).toEqual([]);

  const slugs = async (): Promise<string[]> => (await (await callSupabase("/rest/v1/recipes?select=receptapi_slug&receptapi_slug=not.is.null", {}, account.token)).json()).map((row: { receptapi_slug: string }) => row.receptapi_slug);
  for (const total of [4, 8]) {
    expect(await answerFor(account)('{"types":["fisk"],"count":4}')).toEqual({});
    expect(new Set(await slugs()).size).toBe(Math.min(total, 6));
  }
});

/** A week with a recipe. ReceptAPI answers when the test says so. */
async function openWithRecipe(page: Page, account: Account) {
  let answer = () => {};
  const mayAnswer = new Promise<void>((resolve) => (answer = resolve));
  const asked = await turnOn(page, async (body) => {
    await mayAnswer;
    return answerFor(account)(body);
  });
  await chooseRecipe(account, "Aaa eget", ["2 dl ris"]);
  await openSuggestions(page, account);
  const before = await titles(page).allInnerTexts();
  return { asked, answer, before };
}
const findMore = (page: Page) => page.getByRole("button", { name: "Hitta fler på nätet" });

test("BR-11-E den som vill ha fler hämtar en omgång från nätet, och inget i veckan ändras", { tag: "@webkit" }, async ({ page }) => {
  const account = await createAccountWithHousehold();
  await callSupabase("/rest/v1/exclusions", { method: "POST", body: JSON.stringify({ kind: "allergy", name: "lupin" }) }, account.token);
  const { asked, answer, before } = await openWithRecipe(page, account);
  await findMore(page).click();
  await expect(page.getByText("Letar recept på nätet. Det tar ungefär tio sekunder.")).toBeVisible();
  await expect(findMore(page)).toBeDisabled();
  answer();
  await expect(page.getByText(/^\d+ nya recept ligger sist bland förslagen\.$/)).toBeVisible();
  const after = await titles(page).allInnerTexts();
  expect(after.slice(0, before.length)).toEqual(before);
  expect(after.slice(before.length).every((title) => title.startsWith("Nätets") && !title.endsWith(" 0"))).toBe(true);
  await expect(count(page)).toHaveText("1 av 7 valda");
  expect(asked).toHaveLength(1);
  await expectToWorkOnPhones(page);
  // They are still there after a look at one of them.
  await titles(page).last().click();
  await goTo(page, "Tillbaka till veckans recept");
  await expect(titles(page)).toHaveText(after);
});

for (const isBackFirst of [true, false]) {
  test(`BR-11-E recepten kommer fram också när någon tittar på ett recept medan appen letar (tillbaka ${isBackFirst ? "före" : "efter"} svaret)`, async ({ page }) => {
    const account = await createAccountWithHousehold();
    const { asked, answer, before } = await openWithRecipe(page, account);
    const isAsked = page.waitForRequest("**/functions/v1/fraga-receptapi");
    await findMore(page).click();
    await isAsked;
    await titles(page).first().click();
    if (!isBackFirst) {
      const isAnswered = page.waitForResponse("**/functions/v1/fraga-receptapi");
      answer();
      await isAnswered;
    }
    await goTo(page, "Tillbaka till veckans recept");
    if (isBackFirst) {
      await expect(findMore(page)).toBeDisabled();
      answer();
    }
    await expect(page.getByText(/nya recept ligger sist bland förslagen\.$/)).toBeVisible();
    expect((await titles(page).allInnerTexts()).slice(before.length)).not.toEqual([]);
    await expect(findMore(page)).toBeEnabled();
    expect(asked).toHaveLength(1);
  });
}

for (const [problem, text] of [["usedUp", "Dagens hämtningar från ReceptAPI är slut."], ["nothing", "Inget av recepten som vi hämtade från ReceptAPI gick att använda."], ["failed", "Det går inte att hämta från ReceptAPI just nu."]] as const) {
  test(`BR-11-E går det inte att hitta fler säger appen det och behåller förslagen (${problem})`, async ({ page }) => {
    const account = await createAccountWithHousehold();
    await turnOn(page, async () => ({ problem }));
    await chooseRecipe(account, "Aaa eget", ["2 dl ris"]);
    await openSuggestions(page, account);
    const before = await titles(page).allInnerTexts();
    await findMore(page).click();
    await expect(page.getByText(text)).toBeVisible();
    await expect(findMore(page)).toBeEnabled();
    await expect(titles(page)).toHaveText(before);
  });
}

test("BR-11-A når appen inte ReceptAPI kommer förslagen från de andra recepten, och appen säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await turnOn(page, async () => ({ problem: "failed" }));
  await openSuggestions(page, account);
  await expect(page.getByText("Det går inte att hämta från ReceptAPI just nu. Förslagen kommer från recepten som redan finns i appen.")).toBeVisible();
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(titles(page)).toHaveCount(10);
  await expect(page.getByRole("link", { name: attribution })).toHaveCount(0);
  await expectNoAxeErrors(page);
});

test("BR-11-A gick inget av det hämtade att använda säger appen det", async ({ page }) => {
  await turnOn(page, async () => ({ problem: "nothing" }));
  await openSuggestions(page, await createAccountWithHousehold());
  await expect(page.getByText("Inget av recepten som vi hämtade från ReceptAPI gick att använda. Förslagen kommer från recepten som redan finns i appen.")).toBeVisible();
  await expect(count(page)).toHaveText("7 av 7 valda");
});

test("BR-11-A är dagens gräns nådd frågar appen inte alls, men säger det", async ({ page }) => {
  const asked = await turnOn(page, async () => ({}), "usedUp");
  await openSuggestions(page, await createAccountWithHousehold());
  await expect(page.getByText("Dagens hämtningar från ReceptAPI är slut.")).toBeVisible();
  await expect(count(page)).toHaveText("7 av 7 valda");
  expect(asked).toEqual([]);
});

test("BR-11-A, BR-11-E källan är avstängd från början, och då görs och sägs inget och knappen syns inte", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const asked: string[] = [];
  page.on("request", (request) => void (request.url().includes("fraga-receptapi") && asked.push(request.url())));
  let answer = () => {};
  const mayAnswer = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rpc/receptapi_status", async (route) => {
    await mayAnswer;
    await route.continue();
  });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByText("Letar recept till veckan.")).toBeVisible();
  await expect(page.getByText("Letar nya recept på nätet också.")).toHaveCount(0);
  const status = page.waitForResponse("**/rpc/receptapi_status");
  answer();
  expect(await (await status).json()).toBe("off");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(page.getByText("ReceptAPI")).toHaveCount(0);
  await page.waitForLoadState("networkidle");
  await expect(findMore(page)).toHaveCount(0);
  expect(asked).toEqual([]);
  // The function gets the same answer, and the names of its questions are right.
  const { VITE_SUPABASE_URL: supabaseUrl, VITE_SUPABASE_KEY: apikey = "" } = process.env;
  const database = databaseFor(new Request("https://projekt.example", { headers: { apikey, authorization: `Bearer ${account.token}` } }), supabaseUrl);
  expect(await database.claim(15)).toBe("off");
  await database.release({});
});

test("BR-2-A, BR-8-A fyller någon annan veckan medan recepten hämtas blir den inte dubbel", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  let isFilled = () => {};
  const filled = new Promise<void>((resolve) => (isFilled = resolve));
  await turnOn(page, async (body) => {
    const answer = await (await askAs(account, body)).json();
    await filled;
    return answer;
  });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByText("Letar nya recept på nätet också.")).toBeVisible();
  await expectNoAxeErrors(page);

  const family = await browser.newPage();
  await family.clock.setFixedTime(monday);
  await openSuggestions(family, await createAccountInHouseholdOf(account));
  await expect(count(family)).toHaveText("7 av 7 valda");
  await family.waitForLoadState("networkidle");
  const days = await family.getByRole("list", { name: "Valda recept" }).getByRole("listitem").allInnerTexts();
  isFilled();
  await expect(titles(page).first()).toBeVisible();
  await expect(page.getByRole("list", { name: "Valda recept" }).getByRole("listitem")).toHaveText(days);
  await page.waitForLoadState("networkidle");
  await expect(count(page)).toHaveText("7 av 7 valda");
});

test("SYN-3-A en allergen som bara ReceptAPI anger utesluter receptet", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await callSupabase("/rest/v1/exclusions", { method: "POST", body: JSON.stringify({ kind: "allergy", name: "lupin" }) }, account.token);
  await turnOn(page, async (body) => {
    const { types } = JSON.parse(body);
    return (await askAs(account, JSON.stringify({ types: types.slice(0, 1), count: 4 }))).json();
  });
  await openSuggestions(page, account);
  await page.getByRole("button", { name: "Visa alla recept" }).click();
  // Four are fetched, and the first of them has lupin according to ReceptAPI.
  await expect(titles(page).filter({ hasText: "Nätets" })).toHaveCount(3);
  await expect(titles(page).filter({ hasText: / 0$/ })).toHaveCount(0);
});

test("BR-11-A, BR-11-D ett sparat recept vars rader appen har lärt sig läsa föreslås utan att hämtas igen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const recipe = { slug: "sparat", title: "Nätets sparade", source_url: "https://www.exempel.se/sparat", minutes: 35, servings: 4, allergens: [] };
  const ingredients = ["400 g kycklingfilé", "1 mogen avokado"].map((original) => ({ original, status: "unsure" }));
  await callSupabase("/rest/v1/rpc/save_receptapi_recipe", { method: "POST", body: JSON.stringify({ ...recipe, ingredients }) }, account.token);
  await turnOn(page, async () => ({}));
  await openSuggestions(page, account);
  await expect(titles(page).filter({ hasText: "Nätets sparade" })).toBeVisible();
  await titles(page).filter({ hasText: "Nätets sparade" }).click();
  await expect(page.getByText("Osäker rad.")).toHaveCount(0);
});

test("SYN-6-F saknas rätter till det som behöver ätas upp söker appen på varan när en tom vecka planeras", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { useUp: ["2 st purjo"] });
  const asked = await turnOn(page, answerFor(account));
  await openSuggestions(page, account);
  await expect(count(page)).toHaveText("7 av 7 valda");
  const chosen = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: /^Ta bort / }), hasText: "Använder upp purjo" });
  await expect(chosen.filter({ hasText: "Nätets purjo" })).not.toHaveCount(0);
  // Only the name of the ware, and nothing else about the household.
  expect(asked.map((body) => JSON.parse(body))).toEqual([{ types: expect.any(Array), count: 12, wares: ["purjo"], wareTypes: expect.any(Array) }]);
});
