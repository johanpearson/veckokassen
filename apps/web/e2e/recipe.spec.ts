import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn } from "./accounts";
import { monday } from "./open-list";
import { showWholePage } from "./whole-page";
import { expectStill } from "./works-on-phones";

const sharedId = randomUUID();
test.beforeAll(() => {
  // Nobody knows what kind of food it is, so the app never suggests it to the households in the other tests.
  runSql(`with shared as (insert into public.recipes (id, title, minutes, servings) values ('${sharedId}', 'Gemensam pasta', 20, 4) returning id)
    insert into public.recipe_ingredients (recipe_id, position, original, status, item, amount, unit) select id, 1, '400 g drakfrukt', 'clear', 'drakfrukt', 400, 'g' from shared`);
});
test.afterAll(() => void runSql(`delete from public.recipes where id = '${sharedId}'`));

const clear = (original: string, item: string, amount: number | null, unit: string | null) => ({ original, status: "clear", item, amount, unit });
const salmon = {
  title: "Ugnslax med dill och potatis",
  source_url: "https://www.exempel.se/recept/ugnslax",
  minutes: 35,
  // As many as in a new household, so the amounts are the written ones.
  servings: 2,
  ingredients: [
    clear("600 g laxfilé", "laxfilé", 600, "g"),
    clear("800 g kokt potatis", "potatis", 800, "g"),
    clear("2 dl crème fraiche", "crème fraiche", 2, "dl"),
    clear("1 knippe dill", "dill", 1, "knippe"),
    clear("1 citron", "citron", 1, "st"),
    clear("2 förp ärtor", "ärtor", 2, "förpackning"),
    clear("Salt", "salt", null, null),
    { original: "jordnötter till servering", status: "skipped" },
  ],
};

async function createRecipe(recipe: object = salmon) {
  const account = await createAccountWithHousehold();
  const response = await callSupabase("/rest/v1/rpc/save_recipe", { method: "POST", body: JSON.stringify(recipe) }, account.token);
  return { account, id: String(await response.json()) };
}
async function openRecipe(page: Page, { account, id }: { account: { email: string }; id: string }) {
  await signIn(page, account);
  await page.goto(`vara-recept/${id}`);
  await expect(page.getByRole("heading", { name: "Det här behövs" })).toBeVisible();
}
const heart = (page: Page) => page.getByRole("banner").getByRole("button");
const notes = (page: Page) => page.getByLabel("Egna anteckningar");
const saveNotes = async (page: Page, text: string, answer = "Anteckningarna är sparade.") => {
  await notes(page).fill(text);
  await page.getByRole("button", { name: "Spara anteckningar" }).click();
  await expect(page.locator("form").getByRole("status")).toContainText(answer);
  await expect(notes(page)).toHaveValue(text);
};

test("BR-11-C receptet öppnas från Våra recept och visar källa, ingredienser och påminnelsen om allergi", async ({ page }) => {
  const { account } = await createRecipe();
  await signIn(page, account);
  await openTab(page, "Recept");
  await page.getByRole("link", { name: salmon.title }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(salmon.title);
  await expect(page.getByText("35 min, 2 portioner, från exempel.se")).toBeVisible();
  await expect(page.getByRole("link", { name: "Läs stegen på exempel.se" })).toHaveAttribute("href", salmon.source_url);
  await expect(page.getByRole("listitem")).toHaveText([
    "600 glaxfilé",
    "800 gpotatisFör 2 portioner: 800 g kokt potatis",
    "2 dlcrème fraiche",
    "1 knippedill",
    "1 stcitron",
    "2 förpackningarärtorFör 2 portioner: 2 förp ärtor",
    "salt",
    "jordnötter till serveringHoppades över när receptet sparades.",
  ]);
  await expect(page.getByText("Är någon allergisk? Läs alltid originalreceptet och förpackningen.")).toBeVisible();
  await page.getByRole("link", { name: "Tillbaka till Våra recept" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Våra recept");
});

test("BR-3-A mängderna för veckan går att mäta upp, med receptets egen rad och portioner under", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const ingredients = [clear("1 msk riven färsk ingefära", "färsk ingefära", 1, "msk"), clear("2 klyftor vitlök", "vitlök", 2, "klyfta"), clear("400 g ris", "ris", 400, "g")];
  // For two adults, a third of the recipe.
  await openRecipe(page, await createRecipe({ ...salmon, servings: 6, ingredients }));
  await expect(page.getByRole("listitem")).toHaveText([
    "ca ¼ mskfärsk ingefäraFör 6 portioner: 1 msk riven färsk ingefära",
    "ca ½ klyftavitlökFör 6 portioner: 2 klyftor vitlök",
    "133,33 grisFör 6 portioner: 400 g ris",
  ]);
});

test("BR-13-A tallriken lämnar plats för ingredienserna i 360 px, och tillbaka och hjärtat täcker inte varandra eller texten", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openRecipe(page, await createRecipe());
  await expectStill(page);
  const [back, like, sheet] = [page.getByRole("link", { name: /^Tillbaka/ }), heart(page), page.getByRole("main")];
  const box = async (each: typeof back) => (await each.boundingBox()) ?? { y: Number.NaN, height: Number.NaN };
  const end = async (each: typeof back) => (await box(each)).y + (await box(each)).height;
  expect((await box(sheet)).y).toBeLessThan(200);
  expect(await end(back)).toBeLessThan((await box(like)).y);
  expect(await end(like)).toBeLessThan((await box(sheet)).y);
});

const nutrition = (page: Page) => page.locator("section").filter({ has: page.getByRole("heading", { name: "Näring per portion" }) });

test("BR-4-A BR-4-C receptet visar näring per portion, källan och vad som inte är medräknat", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const ingredients = [clear("400 g ris", "ris", 400, "g"), clear("2 msk kalvfond", "kalvfond", 2, "msk"), clear("2 dl rårörda lingon", "rårörda lingon", 2, "dl"), clear("Salt", "salt", null, null)];
  await openRecipe(page, await createRecipe({ ...salmon, ingredients }));
  // 200 g of rice and 110 g of lingonberries each.
  await expect(nutrition(page).getByRole("definition")).toHaveText(["826 kcal", "16 g", "2 g", "182 g", "3 g"]);
  const details = [nutrition(page).getByText("Räknat som liknande vara: 2 dl rårörda lingon (lingonsylt)."), nutrition(page).getByText("Inte medräknat: 2 msk kalvfond.")];
  await expect(nutrition(page).getByText("De är ungefärliga.")).toBeVisible();
  for (const each of details) await expect(each).toBeHidden();
  await nutrition(page).getByText("Så är det räknat").focus();
  await page.keyboard.press("Enter");
  for (const each of details) await expect(each).toBeVisible();
  await expect(nutrition(page).getByRole("link", { name: "Näringsvärden från Livsmedelsverket" })).toHaveAttribute("href", /^https:\/\/www\.livsmedelsverket\.se\//);
  await expect(nutrition(page).getByRole("link", { name: "Licens CC BY 4.0" })).toHaveAttribute("href", /creativecommons\.org\/licenses\/by\/4\.0/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await expectStill(page);
  for (const target of await nutrition(page).locator("a, summary").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test("BR-4-B ett recept med en okänd vara visar minst det som resten har, och säger vilken rad som inte är med", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openRecipe(page, await createRecipe({ ...salmon, ingredients: [...salmon.ingredients, clear("500 g drakfrukt", "drakfrukt", 500, "g")] }));
  await expect(nutrition(page).getByText("Räknat utan 500 g drakfrukt, som appen är osäker på. Värdena kan vara högre.")).toBeVisible();
  // No ware is counted as another or left out.
  await expect(nutrition(page).getByText("Så är det räknat")).toHaveCount(0);
  await expect(nutrition(page).getByRole("definition").first()).toHaveText(/^minst [\d\s]+\skcal$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

for (const kind of ["från nätet", "gemensamt"]) {
  test(`BR-12-A hjärtat och anteckningarna på ett recept ${kind} syns för den andra i hushållet, BR-8-C men inte för andra`, async ({ page, browser }) => {
    const recipe = await createRecipe();
    if (kind === "gemensamt") recipe.id = sharedId;
    await openRecipe(page, recipe);
    // A recipe from a link is saved from the start.
    if (kind === "från nätet") {
      await heart(page).click();
      await expect(heart(page)).toHaveAccessibleName("Spara i Våra recept");
      await expect(page.getByText("Borttaget från Våra recept.")).toBeVisible();
    }
    await heart(page).click();
    await expect(page.getByText("Sparat i Våra recept.")).toBeVisible();
    await saveNotes(page, "marinera kvällen innan");

    const family = await browser.newPage();
    await openRecipe(family, { account: await createAccountInHouseholdOf(recipe.account), id: recipe.id });
    await expect(heart(family)).toHaveAccessibleName("Ta bort från Våra recept");
    await expect(notes(family)).toHaveValue("marinera kvällen innan");
    await saveNotes(family, "");
    await page.reload();
    await expect(heart(page)).toHaveAccessibleName("Ta bort från Våra recept");
    await expect(notes(page)).toHaveValue("");
    await saveNotes(page, "vår hemlis");

    const stranger = await browser.newPage();
    await signIn(stranger, await createAccountWithHousehold());
    await stranger.goto(`vara-recept/${recipe.id}`);
    if (kind === "gemensamt") {
      await expect(heart(stranger)).toHaveAccessibleName("Spara i Våra recept");
      await expect(notes(stranger)).toHaveValue("");
    } else await expect(stranger.getByRole("heading")).toHaveText("Receptet finns inte. Det kan ha tagits bort.");
  });
}

test("BR-12-A en anteckning som den andra i hushållet hann skriva först skrivs inte över", async ({ page, browser }) => {
  const recipe = await createRecipe();
  await openRecipe(page, recipe);
  const family = await browser.newPage();
  await openRecipe(family, { account: await createAccountInHouseholdOf(recipe.account), id: recipe.id });
  await saveNotes(family, "marinera kvällen innan");
  await saveNotes(page, "200 grader", "Någon annan har ändrat anteckningarna.");
  await family.reload();
  await expect(notes(family)).toHaveValue("marinera kvällen innan");
  await saveNotes(family, "ändrad");
  await saveNotes(family, "ändrad igen");
});

test("BR-12-A utan nät säger hjärtat och anteckningarna att det inte gick, och texten finns kvar", async ({ page, context }) => {
  await openRecipe(page, await createRecipe());
  await context.setOffline(true);
  await heart(page).click();
  await expect(page.getByText("Våra recept ändrades inte.")).toBeVisible();
  await expect(heart(page)).toHaveAccessibleName("Ta bort från Våra recept");
  await saveNotes(page, "en tanke", "Anteckningarna sparades inte.");
});

test("BR-13-A receptsidan ser ut som senast godkända skärmbild, utan axe-fel", async ({ page }) => {
  await page.clock.setFixedTime(monday);
  await openRecipe(page, await createRecipe());
  await showWholePage(page);
  await expect(page).toHaveScreenshot("recipe.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("BR-13-A receptsidan håller i 360 px och har tryckytor på minst 44 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const long = "superlångtnamnutanmellanslagsominteryms";
  await openRecipe(page, await createRecipe({ ...salmon, title: long, ingredients: [clear(long, long, 12345.678, "förpackning")] }));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await expectStill(page);
  for (const target of await page.locator("button, textarea, a").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
