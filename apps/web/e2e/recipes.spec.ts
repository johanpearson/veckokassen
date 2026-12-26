import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { showWholePage } from "./whole-page";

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

const openRecipes = async (page: Page, account?: { email: string }) => {
  await signIn(page, account ?? (await createAccountWithHousehold()));
  await openTab(page, "Recept");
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

const review = async (page: Page, answer: object = recipe) => {
  await answerWith(page, { json: answer });
  await fetchLink(page, "https://exempel.se/r/1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stämmer det här?");
};
const save = (page: Page) => page.getByRole("button", { name: "Spara i Våra recept" }).click();
const skipParsley = (page: Page) => page.getByRole("button", { name: "Hoppa över: en rejäl näve bladpersilja" }).click();
const saveWithoutParsley = async (page: Page) => {
  await skipParsley(page);
  await save(page);
};
const parsley = (page: Page) => page.getByRole("group", { name: "en rejäl näve bladpersilja" });
const savedRecipes = (page: Page) => page.getByRole("main").getByRole("listitem");

test("BR-11-D en osäker rad rättas, receptet sparas och syns med källa för hela hushållet, BR-8-C men inte för andra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await openRecipes(page, account);
  await expect(page.getByText("Här är det tomt än.")).toBeVisible();
  await review(page);
  await expect(page.getByLabel("Titel")).toHaveValue("Halloumi med kikärter");
  await expect(page.getByLabel("Tid i minuter")).toHaveValue("25");
  await expect(page.getByLabel("Portioner")).toHaveValue("4");
  await expect(page.getByText("I receptet: ½ dl olivolja, gärna kallpressad")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Kvar innan du kan spara: 1 rad.");
  await save(page);
  await expect(parsley(page).getByLabel("Vara")).toBeFocused();
  await parsley(page).getByLabel("Vara").fill("bladpersilja");
  await parsley(page).getByLabel("Mängd").fill("1");
  await parsley(page).getByLabel("Enhet").selectOption("kruka");
  await expect(page.getByRole("status")).toBeEmpty();
  await save(page);
  await expect(page.getByRole("status")).toHaveText("Receptet är sparat. Hela hushållet ser det.");
  await expect(savedRecipes(page)).toHaveText(["Halloumi med kikärterexempel.se"]);

  const family = await browser.newPage();
  await openRecipes(family, await createAccountInHouseholdOf(account));
  await expect(savedRecipes(family)).toHaveCount(1);
  const stranger = await browser.newPage();
  await openRecipes(stranger, await createAccountWithHousehold());
  await expect(stranger.getByText("Här är det tomt än.")).toBeVisible();
});

test("BR-11-B samma länk två gånger ger ett recept, med säkra rader, tid och portioner rättade", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openRecipes(page, account);
  await review(page);
  await saveWithoutParsley(page);
  await expect(savedRecipes(page)).toHaveCount(1);
  await review(page);
  await page.getByLabel("Titel").fill("Halloumigryta");
  await page.getByLabel("Tid i minuter").fill("40");
  await page.getByLabel("Portioner").fill("6");
  await page.getByRole("button", { name: "Ändra: 400 g halloumi" }).click();
  await expect(page.getByRole("group", { name: "400 g halloumi" }).getByLabel("Vara")).toBeFocused();
  await page.getByRole("group", { name: "400 g halloumi" }).getByLabel("Mängd").fill("2,5");
  await page.getByRole("group", { name: "400 g halloumi" }).getByLabel("Enhet").selectOption("hg");
  await saveWithoutParsley(page);
  await expect(savedRecipes(page)).toHaveText(["Halloumigrytaexempel.se"]);
  await savedRecipes(page).getByRole("link").click();
  await expect(page.getByText("40 min, 6 portioner, från exempel.se")).toBeVisible();

  const rows = await callSupabase(`/rest/v1/recipe_ingredients?recipe_id=eq.${page.url().split("/").at(-1)}&select=original,status,item,amount,unit&order=position`, {}, account.token);
  expect(await rows.json()).toEqual([
    { original: "400 g halloumi", status: "clear", item: "halloumi", amount: 2.5, unit: "hg" },
    { original: "½ dl olivolja, gärna kallpressad", status: "clear", item: "olivolja", amount: 0.5, unit: "dl" },
    { original: "Salt och peppar", status: "clear", item: "salt och peppar", amount: null, unit: null },
    { original: "en rejäl näve bladpersilja", status: "skipped", item: null, amount: null, unit: null },
  ]);
});

test("BR-11-D tid, portioner och titel som saknas måste fyllas i, och en överhoppad rad går att ta med igen", async ({ page }) => {
  await openRecipes(page);
  await review(page, { ...recipe, title: null, minutes: null, servings: null });
  await expect(page.getByRole("status")).toHaveText("Kvar innan du kan spara: titel, tid, portioner, 1 rad.");
  await save(page);
  await expect(page.getByLabel("Titel")).toBeFocused();
  await skipParsley(page);
  await expect(page.getByRole("status")).toHaveText("Kvar innan du kan spara: titel, tid, portioner.");
  await expect(page.getByRole("button", { name: "Ta med: en rejäl näve bladpersilja" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(parsley(page).getByLabel("Vara")).toBeFocused();
});

test("BR-11-D när bara mängden saknas säger appen det och fyller i varan", async ({ page }) => {
  await openRecipes(page);
  await review(page, { ...recipe, ingredients: [{ original: "kycklingfilé", confident: false, item: null, amount: null, unit: null, notes: [] }] });
  await expect(page.getByText("Ange mängd, till exempel 25 g.")).toBeVisible();
  await expect(page.getByLabel("Vara")).toHaveValue("kycklingfilé");
});

test("BR-11-D en underrubrik är inget att rätta, visas som rubrik på receptet och går att ta med som vara", async ({ page }) => {
  await openRecipes(page);
  const row = (original: string, item: string | null) => ({ original, confident: item !== null, item, amount: null, unit: null, notes: [] });
  await review(page, { ...recipe, ingredients: [row("salt", "salt"), row("Tomatsalsa", null), row("gräddfil", "gräddfil")] });
  await expect(page.getByRole("listitem").filter({ hasText: "Tomatsalsa" })).toHaveText("TomatsalsaTa med");
  await expect(page.getByRole("heading", { name: "Tomatsalsa" })).toBeVisible();
  await expect(page.getByRole("status")).toBeEmpty();
  await page.getByRole("button", { name: "Ta med: Tomatsalsa" }).click();
  await expect(page.getByLabel("Vara")).toHaveValue("tomatsalsa");
  await page.getByRole("button", { name: "Hoppa över: Tomatsalsa" }).click();
  await save(page);
  await savedRecipes(page).getByRole("link").click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Tomatsalsa"]);
  await expect(page.getByText("Hoppades över")).toHaveCount(0);
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("BR-11-B utan nät finns rättningarna kvar och går att spara senare", async ({ page, context }) => {
  await openRecipes(page);
  await review(page);
  await page.getByLabel("Titel").fill("Rättad titel");
  await skipParsley(page);
  await context.setOffline(true);
  await save(page);
  await expect(page.getByRole("status")).toHaveText("Receptet sparades inte. Kontrollera nätet och försök igen.");
  await context.setOffline(false);
  await save(page);
  await expect(savedRecipes(page)).toHaveText(["Rättad titelexempel.se"]);
});

test("BR-11-B medan receptet sparas går det inte att ändra eller lämna det", async ({ page }) => {
  await openRecipes(page);
  await review(page);
  await skipParsley(page);
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/rpc/save_recipe", async (route) => {
    await answered;
    await route.continue();
  });
  await save(page);
  await expect(page.locator("form")).toHaveAttribute("inert");
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(/granska$/);
  await expect(page.locator("form")).toHaveAttribute("inert");
  answer();
  await expect(savedRecipes(page)).toHaveCount(1);
});

test("BR-11-B när recepten inte går att nå säger appen det", async ({ page }) => {
  await page.route("**/rest/v1/recipes*", (route) => route.abort());
  await openRecipes(page);
  // Supabase tries a few times first.
  await expect(page.getByRole("alert")).toHaveText("Vi når inte recepten. Kontrollera nätet och försök igen.", { timeout: 12_000 });
  await expect(page.getByRole("button", { name: "Försök igen" })).toBeVisible();
});

test("BR-13-A Våra recept och granskningen ser ut som senast godkända skärmbild, utan axe-fel", async ({ page }) => {
  await openRecipes(page);
  await answerWith(page, { status: 422 });
  await fetchLink(page, recipe.url);
  await expect(page.getByRole("status")).toContainText("Vi hittade inget recept");
  await expect(page.getByText("Här är det tomt än.")).toBeVisible();
  await expect(page).toHaveScreenshot("recipes-error.png");
  await expectNoAxeErrors(page);
  await page.unroute("**/functions/v1/importera-recept");
  await review(page);
  await page.getByRole("button", { name: "Ändra: 400 g halloumi" }).click();
  await page.getByRole("button", { name: "Hoppa över: 400 g halloumi" }).click();
  await showWholePage(page);
  await expect(page).toHaveScreenshot("imported.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoAxeErrors(page);
  await saveWithoutParsley(page);
  await expect(savedRecipes(page)).toHaveCount(1);
  await expect(page).toHaveScreenshot("recipes.png");
  await expectNoAxeErrors(page);
});

test("BR-13-A Våra recept och granskningen håller i 360 px och har tryckytor på minst 44 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const long = "Superlångtreceptnamnutanmellanslagsominteryms";
  await openRecipes(page);
  await review(page, { ...recipe, title: long, ingredients: [...recipe.ingredients, { ...recipe.ingredients[3], original: long }] });
  const expectToFit = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    for (const target of await page.locator("button, input, select, a").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  };
  await expectToFit();
  for (const row of ["en rejäl näve bladpersilja", long]) await page.getByRole("button", { name: `Hoppa över: ${row}` }).click();
  // The long row could be anything.
  await page.getByRole("button", { name: "Vego" }).click();
  await save(page);
  await expect(savedRecipes(page)).toHaveCount(1);
  await expectToFit();
});
