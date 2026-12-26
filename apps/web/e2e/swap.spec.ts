import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountWithHousehold, signIn } from "./accounts";
import { call, planWeek, suggestNothing, thisWeek } from "./choose-recipe";
import { goTo, monday } from "./open-list";
import { openChoices } from "./plan-screen";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const pressAndSave = async (page: Page, name: string) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_week_plan") && response.request().method() === "POST");
  await press(page, name);
  expect((await saved).ok()).toBe(true);
};
const isPressed = (page: Page, name: string, pressed: boolean) => expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", String(pressed));
const count = (page: Page) => page.getByRole("contentinfo").getByRole("status");
const typeCounts = (page: Page) => page.getByRole("main").getByRole("status").first();
const rows = (page: Page) => page.getByRole("main").locator(".choose-list li");
const titles = (page: Page) => rows(page).locator("h2");
const rowsWith = (page: Page, button: RegExp) => rows(page).filter({ has: page.getByRole("button", { name: button }) });
const marked = (page: Page) => rowsWith(page, /^Ta bort /);
const unmarked = (page: Page) => rowsWith(page, /^Välj /);
const openSuggestions = async (page: Page, account: Account) => {
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(titles(page).first()).toBeVisible();
};
const saveRecipe = async (account: Account, name: string, tags: string[], item = "ris") => {
  const id = randomUUID();
  const ingredients = [{ original: `2 dl ${item}`, status: "clear", item, amount: 2, unit: "dl" }];
  await call(account, "rpc/save_own_recipe", { id, title: name, minutes: 45, servings: 2, own_steps: null, ingredients, tags });
  return id;
};
const chooseNew = async (account: Account, name: string, tags: string[], item?: string) => {
  const id = await saveRecipe(account, name, tags, item);
  await call(account, "week_recipes", { week: thisWeek, recipe_id: id });
  return id;
};
/** Changes to the week do not reach the database. */
const stopSaving = (page: Page) => page.route("**/rpc/change_week", (route) => route.fulfill({ status: 400 }));
const expectNothingToSwap = async (page: Page, name: string) => {
  await press(page, `Byt ${name}`);
  await expect(page.getByRole("alert")).toHaveText("Det finns inga fler recept av samma mattyp som följer era val.");
};
const savedWeek = async ({ token }: Account): Promise<string[]> => {
  const found: { recipe_id: string }[] = await (await callSupabase(`/rest/v1/week_recipes?week=eq.${thisWeek}&select=recipe_id`, {}, token)).json();
  return found.map(({ recipe_id: id }) => id).toSorted();
};
/** Presses Byt in the row. Returns the name before and after. */
const swap = async (page: Page, place: number) => {
  const before = await titles(page).nth(place).innerText();
  await rows(page).nth(place).getByRole("button", { name: `Byt ${before}` }).click();
  await expect(titles(page).nth(place)).not.toHaveText(before);
  return { before, after: await titles(page).nth(place).innerText() };
};

test("BR-1-C flera stilar går att välja, och de finns kvar efter omladdning, bara den veckan", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await openChoices(page);
  for (const style of ["Snabbt", "Enkelt", "Långkok", "Bra matlåda"]) await isPressed(page, style, false);
  for (const style of ["Snabbt", "Enkelt", "Långkok", "Bra matlåda", "Enkelt"]) await pressAndSave(page, style);
  await page.reload();
  await expect(page.getByText("Gärna snabbt, långkok, bra matlåda.")).toBeVisible();
  await openChoices(page);
  for (const style of ["Snabbt", "Långkok", "Bra matlåda"]) await isPressed(page, style, true);
  await isPressed(page, "Enkelt", false);
  await press(page, "Nästa vecka");
  await expect(page.getByText("2 vuxna och 7 middagar.")).toBeVisible();
});

test("BR-1-C recept med vald stil kommer först, och hur ofta gäller fortfarande exakt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { fisk: 2 });
  await signIn(page, account);
  await openChoices(page);
  await pressAndSave(page, "Snabbt");
  await goTo(page, "Hitta recept");
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect(typeCounts(page)).toHaveText("Fisk 2 av 2");
  // The starter pack has more than 10 quick ones.
  await expect(titles(page)).toHaveCount(10);
  const minutes = (await rows(page).locator("span.support").allInnerTexts()).map((text) => Number.parseInt(text, 10));
  expect(Math.max(...minutes)).toBeLessThanOrEqual(30);
});

test("BR-2-C Byt ersätter ett omarkerat förslag på samma plats, och det bortbytta kommer inte tillbaka", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openSuggestions(page, account);
  await expect(count(page)).toHaveText("7 av 7 valda");
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);
  const week = await savedWeek(account);
  const place = (await titles(page).allInnerTexts()).indexOf(await unmarked(page).first().locator("h2").innerText());
  const { before, after } = await swap(page, place);
  await expect(page.getByText(`${before} byttes mot ${after}.`)).toBeAttached();
  await expect(page.getByRole("button", { name: `Byt ${after}` })).toBeFocused();
  await expect(unmarked(page)).toHaveCount(3);
  expect(await savedWeek(account)).toEqual(week);
  const again = await swap(page, place);
  expect([before, after]).not.toContain(again.after);

  const shown = await titles(page).allInnerTexts();
  await page.reload();
  await expect(titles(page)).toHaveText(shown);
  await goTo(page, "Planera");
  await goTo(page, "Hitta recept");
  await expect(titles(page)).toHaveCount(10);
  await press(page, "Föreslå en ny vecka");
  await page.getByRole("dialog").getByRole("button", { name: "Föreslå en ny vecka" }).click();
  await expect(count(page)).toHaveText("7 av 7 valda");
  for (const gone of [before, after]) expect(await titles(page).allInnerTexts()).not.toContain(gone);
});

test("BR-2-C Byt på ett markerat recept ger ett av samma mattyp, som sparas i veckan", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const id = await chooseNew(account, "Aaa kyckling", ["kyckling"]);
  await planWeek(account, { kyckling: 1 });
  await openSuggestions(page, account);
  await expect(titles(page).first()).toHaveText("Aaa kyckling");
  const { after } = await swap(page, 0);
  await expect(marked(page).locator("h2")).toHaveText([after]);
  await expect(count(page)).toHaveText("1 av 7 valda");
  await expect(typeCounts(page)).toHaveText("Kyckling 1 av 1");
  await expect.poll(() => savedWeek(account)).not.toContain(id);
  expect(await savedWeek(account)).toHaveLength(1);
  await page.reload();
  await expect(marked(page).locator("h2")).toHaveText([after]);
});

test("BR-2-C finns inget att byta till säger appen det, och receptet ligger kvar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseNew(account, "Aaa ovanligt", ["fisk", "kyckling"]);
  await openSuggestions(page, account);
  await expectNothingToSwap(page, "Aaa ovanligt");
  await expect(count(page)).toHaveText("1 av 7 valda");
  await expect(titles(page).first()).toHaveText("Aaa ovanligt");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot("nothing-to-swap.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.getByRole("button", { name: /^Byt / }).all()) {
    const box = await target.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  }
});

test("SYN-3-A Byt ger aldrig något som är uteslutet", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await call(account, "exclusions", { kind: "dislike", name: "ris" });
  await saveRecipe(account, "Aaa ris", ["fisk", "kyckling"]);
  await chooseNew(account, "Aaa pasta", ["fisk", "kyckling"], "pasta");
  await openSuggestions(page, account);
  await expectNothingToSwap(page, "Aaa pasta");
});

test("BR-2-C ett byte som inte gick att spara tas tillbaka och appen säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openSuggestions(page, account);
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);
  const week = await marked(page).locator("h2").allInnerTexts();
  await stopSaving(page);
  await press(page, `Byt ${week[0]}`);
  await expect(page.getByRole("alert")).toHaveText("Veckan ändrades inte. Kontrollera nätet och försök igen.");
  expect((await marked(page).locator("h2").allInnerTexts()).toSorted()).toEqual(week.toSorted());
});

test("BR-2-C följer ingen vecka valen går det ändå att byta mot samma mattyp", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseNew(account, "Aaa kyckling", ["kyckling"]);
  await suggestNothing(account);
  await openSuggestions(page, account);
  await swap(page, 0);
  await expect(typeCounts(page)).toContainText("Kyckling 1 av 3");
});

test("BR-2-C ett byte som inte gick att spara går att göra om, även när det bara finns ett recept att byta till", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseNew(account, "Aaa ett", ["fisk", "kyckling"]);
  await openSuggestions(page, account);
  // Saved later than the suggestions were made, so it is not among them.
  await saveRecipe(account, "Aaa två", ["fisk", "kyckling"]);
  await page.reload();
  await expect(page.getByRole("button", { name: "Byt Aaa ett" })).toBeEnabled();
  await stopSaving(page);
  await press(page, "Byt Aaa ett");
  await expect(page.getByRole("alert")).toHaveText("Veckan ändrades inte. Kontrollera nätet och försök igen.");
  await expect(titles(page).first()).toHaveText("Aaa ett");
  await page.unroute("**/rpc/change_week");
  await press(page, "Byt Aaa ett");
  await expect(marked(page).locator("h2")).toHaveText(["Aaa två"]);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-2-C den som markerar det nya receptet är kvar på markeringen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseNew(account, "Aaa kyckling", ["kyckling"]);
  await openSuggestions(page, account);
  const { after } = await swap(page, 0);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: `Ta bort ${after}` }).press("Enter");
  await expect(page.getByRole("button", { name: `Välj ${after}` })).toBeFocused();
});

test("BR-2-C ett byte medan det förra sparas ändrar inget, och appen säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openSuggestions(page, account);
  await expect.poll(async () => (await savedWeek(account)).length).toBe(7);
  await page.route("**/rpc/change_week", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await swap(page, 0);
  const second = await titles(page).nth(1).innerText();
  await press(page, `Byt ${second}`);
  await expect(page.getByRole("alert")).toHaveText("Veckan sparas fortfarande. Försök igen om en stund.");
  await expect(titles(page).nth(1)).toHaveText(second);
});

test("BR-2-C är för många bortbytta kommer de inte tillbaka, och appen säger varför veckan inte går ihop", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await saveRecipe(account, "Aaa ett", ["fisk", "kyckling"]);
  await saveRecipe(account, "Aaa två", ["fisk", "kyckling"]);
  // Only those two are both, so they fill the week.
  await planWeek(account, { dinners: 1, fisk: 1, kyckling: 1 });
  await openSuggestions(page, account);
  await expect.poll(async () => (await savedWeek(account)).length).toBe(1);
  const names = (await titles(page).allInnerTexts()).filter((name) => name.startsWith("Aaa"));
  expect(names).toHaveLength(2);
  await press(page, `Välj ${names[1]}`);
  await expect(page.getByRole("alert")).toHaveText("Veckan är full. Ta bort ett recept först.");
  await expect(page.getByText("Recept som ni har bytt bort räknas inte.")).toHaveCount(0);
  await saveRecipe(account, "Aaa tre", ["fisk", "kyckling"]);
  await page.reload();
  await expect(page.getByRole("button", { name: `Byt ${names[1]}` })).toBeEnabled();
  await swap(page, 1);
  await goTo(page, "Planera");
  await goTo(page, "Hitta recept");
  await expect(page.getByText("Bara 2 recept följer era val.")).toBeVisible();
  await expect(page.getByText("Recept som ni har bytt bort räknas inte.")).toBeVisible();
  await expect(titles(page).filter({ hasText: names[1] ?? "" })).toHaveCount(0);
});
