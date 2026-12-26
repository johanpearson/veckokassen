import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, signIn } from "./accounts";
import { newYearsDay } from "./open-list";
import { showWholePage } from "./whole-page";

const row = (item: string) => ({ original: `500 g ${item}`, status: "clear", item, amount: 500, unit: "g" });

/** Without tags, like the recipes that were saved before there were any. */
async function createRecipe(items: readonly string[], source_url = "https://www.exempel.se/recept/middag") {
  const account = await createAccountWithHousehold();
  const body = { title: "Middag", minutes: 40, servings: 2, source_url, ingredients: items.map(row) };
  const response = await callSupabase("/rest/v1/rpc/save_recipe", { method: "POST", body: JSON.stringify(body) }, account.token);
  return { account, id: String(await response.json()) };
}
async function openRecipe(page: Page, { account, id }: { account: Account; id: string }) {
  await signIn(page, account);
  await page.goto(`vara-recept/${id}`);
  await expect(page.getByRole("heading", { name: "Det här behövs" })).toBeVisible();
}
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const pressAll = async (page: Page, names: readonly string[]) => {
  for (const name of names) await press(page, name);
};
const pressed = (page: Page) => page.locator(".chips [aria-pressed=true]");
const expectTags = (page: Page, text: string) => expect(page.getByText(text, { exact: true })).toBeVisible();
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("BR-1-B ett recept som redan är sparat får ett förslag, som går att ändra för hela hushållet", async ({ page, browser }) => {
  const recipe = await createRecipe(["blandfärs", "ris"]);
  await openRecipe(page, recipe);
  await expectTags(page, "Nöt, fläsk, enkelt");
  await press(page, "Ändra mattyp och stil");
  await expect(pressed(page)).toHaveText(["Nöt", "Fläsk", "Enkelt"]);
  await expect(page.getByRole("button", { name: "Fisk" })).toBeFocused();
  await pressAll(page, ["Fläsk", "Bra matlåda", "Spara mattyp och stil"]);
  await expectTags(page, "Nöt, enkelt, bra matlåda");
  await expect(page.getByRole("button", { name: "Ändra mattyp och stil" })).toBeFocused();

  const family = await browser.newPage();
  await openRecipe(family, { account: await createAccountInHouseholdOf(recipe.account), id: recipe.id });
  await expectTags(family, "Nöt, enkelt, bra matlåda");
});

test("BR-1-B en okänd vara utan kött och fisk gör mattypen osäker, och appen ber om ett val i stället för att gissa", async ({ page }) => {
  await openRecipe(page, await createRecipe(["ris", "drakfrukt"]));
  await expectTags(page, "Osäker mattyp, enkelt");
  await press(page, "Välj mattyp");
  await expect(page.getByRole("group", { name: "Mattyp" })).toHaveAccessibleDescription("Mattypen är osäker. Välj minst en.");
  await expect(pressed(page)).toHaveText(["Enkelt"]);
  await press(page, "Spara mattyp och stil");
  await expect(page.getByRole("button", { name: "Fisk" })).toBeFocused();
  await press(page, "Nöt");
  await press(page, "Spara mattyp och stil");
  await expectTags(page, "Nöt, enkelt");
});

test("BR-1-B utan nät finns valet kvar, och avbryt ändrar inget", async ({ page, context }) => {
  await openRecipe(page, await createRecipe(["laxfilé"]));
  await press(page, "Ändra mattyp och stil");
  await press(page, "Vego");
  await expect(pressed(page)).toHaveText(["Vego", "Enkelt"]);
  await context.setOffline(true);
  await press(page, "Spara mattyp och stil");
  await expect(page.getByText("Valet sparades inte.")).toBeVisible();
  await expect(pressed(page)).toHaveText(["Vego", "Enkelt"]);
  await press(page, "Avbryt");
  await expectTags(page, "Fisk, enkelt");
});

test("BR-1-B startpaketets recept visar sina taggar men går inte att ändra", async ({ page }) => {
  await openRecipe(page, { account: await createAccountWithHousehold(), id: "00000000-0000-4000-8000-000000000067" });
  await expectTags(page, "Nöt, fläsk, enkelt, bra matlåda");
  await expect(page.getByRole("button", { name: "Ändra mattyp och stil" })).toHaveCount(0);
});

test("BR-1-B ett eget recept får ett förslag medan det skrivs, och en okänd vara kräver ett val", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.goto("vara-recept/nytt");
  for (const [label, text] of [["Titel", "Biff"], ["Tid i minuter", "20"], ["Portioner", "2"]] as const) await page.getByLabel(label).fill(text);
  const write = async (text: string) => {
    await page.getByLabel("Lägg till en ingrediens").fill(text);
    await page.getByLabel("Lägg till en ingrediens").press("Enter");
  };
  await write("2 dl ris");
  await expect(pressed(page)).toHaveText(["Vego", "Enkelt"]);
  await write("2 drakfrukter");
  await expect(page.locator(".left")).toHaveText("Kvar innan du kan spara: mattyp.");
  await press(page, "Spara i Våra recept");
  await expect(page.getByRole("button", { name: "Fisk" })).toBeFocused();
  await pressAll(page, ["Nöt", "Bra matlåda", "Spara i Våra recept"]);
  await expectTags(page, "Nöt, snabbt, enkelt, bra matlåda");
  await page.getByRole("link", { name: "Ändra receptet" }).click();
  await expect(pressed(page)).toHaveText(["Nöt", "Enkelt", "Bra matlåda"]);
});

test("BR-1-B mattypen på ett importerat recept går att ändra innan det sparas", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.goto("vara-recept");
  const ingredients = [{ original: "400 g halloumi", confident: true, item: "halloumi", amount: 400, unit: "g", notes: [] }];
  const json = { title: "Halloumi", minutes: 45, servings: 4, url: `https://www.exempel.se/${randomUUID()}`, ingredients };
  await page.route("**/functions/v1/importera-recept", (route) => route.fulfill({ json, headers: { "access-control-allow-origin": "*" } }));
  await page.getByLabel("Klistra in länken").fill(json.url);
  await press(page, "Hämta");
  await expect(pressed(page)).toHaveText(["Vego", "Enkelt"]);
  await press(page, "Enkelt");
  await press(page, "Spara i Våra recept");
  await page.getByRole("main").getByRole("listitem").getByRole("link").click();
  await expectTags(page, "Vego");
});

test("BR-13-A valet av mattyp ser ut som senast godkända skärmbild, håller i 360 px, utan axe-fel", async ({ page }) => {
  await page.clock.setFixedTime(newYearsDay);
  await openRecipe(page, await createRecipe(["ris", "drakfrukt"]));
  await press(page, "Välj mattyp");
  await press(page, "Bra matlåda");
  await showWholePage(page);
  await expect(page).toHaveScreenshot("recipe-tags.png");
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, textarea, a").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
