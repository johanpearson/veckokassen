import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccount, createAccountWithHousehold, signIn } from "./accounts";

const recipe = {
  title: "Halloumi med kikärter",
  minutes: 25,
  servings: 4,
  url: "https://www.exempel.se/recept/halloumi",
  ingredients: [
    { original: "400 g halloumi", confident: true, item: "halloumi", amount: 400, unit: "g", notes: [] },
    { original: "½ dl olivolja, gärna kallpressad", confident: true, item: "olivolja", amount: 0.5, unit: "dl", notes: ["gärna kallpressad"] },
    { original: "Salt och peppar", confident: true, item: "salt och peppar", amount: null, unit: null, notes: [] },
    { original: "en rejäl näve bladpersilja", confident: false, item: null, amount: null, unit: null, notes: [] },
  ],
};

const askFunction = (body: object, token?: string) => callSupabase("/functions/v1/importera-recept", { method: "POST", body: JSON.stringify(body) }, token);

/** The tests never read real pages, so the browser gets the function's answer from here. */
const answerWith = (page: Page, answer: { status?: number; json?: object }) =>
  page.route("**/functions/v1/importera-recept", (route) => route.fulfill({ ...answer, headers: { "access-control-allow-origin": "*" } }));

const openRecipes = async (page: Page) => {
  await signIn(page, await createAccountWithHousehold());
  await page.getByRole("link", { name: "Våra recept" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Våra recept");
};
const fetchLink = async (page: Page, link: string) => {
  await page.getByLabel("Klistra in länken").fill(link);
  await page.getByRole("button", { name: "Hämta" }).click();
};
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("BR-11-B funktionen svarar bara den som är inloggad och med i ett hushåll", async () => {
  const link = { url: "https://127.0.0.1/" };
  expect((await askFunction(link)).status).toBe(401);
  expect((await askFunction(link, "not-a-token")).status).toBe(401);
  expect((await askFunction(link, (await createAccount()).token)).status).toBe(403);
  // Past the check of the account, and stopped by the check of the link.
  expect((await askFunction(link, (await createAccountWithHousehold()).token)).status).toBe(400);
});

test("BR-11-B appen når funktionen och förklarar att länken inte går att använda", async ({ page }) => {
  await openRecipes(page);
  await fetchLink(page, "http://exempel.se/recept");
  await expect(page.getByRole("status")).toHaveText("Länken går inte att använda. Kopiera hela adressen från sidan. Den ska börja med https://.");
  await expect(page.getByLabel("Klistra in länken")).toHaveValue("http://exempel.se/recept");
});

for (const { status, text } of [
  { status: 401, text: "Vi känner inte igen din inloggning." },
  { status: 403, text: "Kontot hör inte till något hushåll." },
  { status: 422, text: "Vi hittade inget recept på sidan." },
  { status: 502, text: "Sidan svarar inte." },
  { status: 500, text: "Vi når inte servern." },
]) {
  test(`BR-11-B svaret ${status} ger felet "${text}"`, async ({ page }) => {
    await openRecipes(page);
    await answerWith(page, { status });
    await fetchLink(page, recipe.url);
    await expect(page.getByRole("status")).toContainText(text);
  });
}

test("BR-11-B utan nät säger appen vad som är fel", async ({ page, context }) => {
  await openRecipes(page);
  await context.setOffline(true);
  await fetchLink(page, recipe.url);
  await expect(page.getByRole("status")).toHaveText("Vi når inte servern. Kontrollera nätet och försök igen.");
});

test("BR-11-B visar det tolkade receptet, BR-11-C med källa och länk och BR-11-D med osäkra rader märkta", async ({ page }) => {
  await openRecipes(page);
  await answerWith(page, { json: recipe });
  await fetchLink(page, "https://exempel.se/r/1");
  await expect(page.getByRole("main")).toMatchAriaSnapshot(`
    - heading "Halloumi med kikärter" [level=2]
    - paragraph:
      - text: 25 min 4 portioner
      - link "exempel.se":
        - /url: https://www.exempel.se/recept/halloumi
    - heading "Ingredienser" [level=3]
    - paragraph: 1 rad är osäker. Den är märkt i listan.
    - list:
      - listitem: 400 g halloumi
      - listitem: "0,5 dl olivolja På sidan: ½ dl olivolja, gärna kallpressad"
      - listitem: salt och peppar
      - listitem:
        - text: en rejäl näve bladpersilja
        - strong: Osäker
  `);
  await page.getByRole("button", { name: "Hämta ett annat recept" }).click();
  await expect(page.getByLabel("Klistra in länken")).toBeVisible();
});

test("BR-11-B det som saknas på sidan syns som tomt", async ({ page }) => {
  await openRecipes(page);
  await answerWith(page, { json: { ...recipe, title: null, minutes: null, servings: null } });
  await fetchLink(page, recipe.url);
  for (const text of ["Titel saknas", "Tid saknas", "Portioner saknas"]) await expect(page.getByText(text)).toBeVisible();
});

test("BR-13-A Våra recept och det hämtade receptet ser ut som senast godkända skärmbild, utan axe-fel", async ({ page }) => {
  await openRecipes(page);
  await expect(page).toHaveScreenshot("recipes.png");
  await expectNoAxeErrors(page);
  await answerWith(page, { status: 422 });
  await fetchLink(page, recipe.url);
  await expect(page.getByRole("status")).toContainText("Vi hittade inget recept");
  await expect(page).toHaveScreenshot("recipes-error.png");
  await expectNoAxeErrors(page);
  await page.unroute("**/functions/v1/importera-recept");
  await answerWith(page, { json: recipe });
  await fetchLink(page, recipe.url);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stämmer det här?");
  await expect(page).toHaveScreenshot("imported.png", { fullPage: true });
  await expectNoAxeErrors(page);
});

test("BR-13-A Våra recept och det hämtade receptet håller i 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openRecipes(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await answerWith(page, { json: { ...recipe, title: "Superlångtreceptnamnutanmellanslagsominteryms" } });
  await fetchLink(page, recipe.url);
  await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
