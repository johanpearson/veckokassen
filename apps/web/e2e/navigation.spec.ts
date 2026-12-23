import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountWithHousehold, signIn } from "./accounts";

/** Signed in at Veckan, with recipes called Gryta 01 and so on. */
async function start(page: Page, { recipes }: { recipes: number }) {
  const account = await createAccountWithHousehold();
  const ids = Array.from({ length: recipes }, () => randomUUID());
  for (const [index, id] of ids.entries()) {
    const recipe = { id, title: `Gryta ${String(index + 1).padStart(2, "0")}`, minutes: 20, servings: 4, own_steps: null, ingredients: [{ original: "2 dl ris", status: "clear", item: "ris", amount: 2, unit: "dl" }] };
    const response = await callSupabase("/rest/v1/rpc/save_own_recipe", { method: "POST", body: JSON.stringify(recipe) }, account.token);
    expect(response.ok).toBe(true);
  }
  await signIn(page, account);
  return ids;
}
const expectTitle = (page: Page, title: string) => expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
const follow = async (page: Page, link: string, title = link) => {
  await page.getByRole("link", { name: link }).click();
  await expectTitle(page, title);
};
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const question = (page: Page) => page.getByRole("dialog", { name: "Lämna utan att spara?" });
/** The phone's own back. Not page.goBack, which waits for a page that may not come. */
const phoneBack = (page: Page) => page.evaluate(() => void setTimeout(() => history.back()));

test("BR-13-A bakåt leder till Våra recept och sedan Veckan, hur många recept man än har öppnat, utan att appen laddas om", async ({ page }) => {
  await start(page, { recipes: 2 });
  await page.evaluate(() => Object.assign(window, { isSameLoad: true }));
  await follow(page, "Våra recept");
  await follow(page, "Gryta 01");
  await follow(page, "Tillbaka till Våra recept", "Våra recept");
  await follow(page, "Gryta 02");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
  await follow(page, "Veckan", "Veckans val");
  await follow(page, "Våra recept");
  await follow(page, "Gryta 01");
  await follow(page, "Tillbaka till Våra recept", "Våra recept");
  await phoneBack(page);
  await expectTitle(page, "Veckans val");
  expect(await page.evaluate(() => "isSameLoad" in window)).toBe(true);
  // Nothing of the app is left below Veckan.
  await phoneBack(page);
  await expect(page).not.toHaveURL(/vara-recept/);
});

test("BR-13-A fliken, sökningen och platsen i listan är kvar efter ett recept", async ({ page }) => {
  await start(page, { recipes: 14 });
  await follow(page, "Våra recept");
  await press(page, "Egna");
  await page.getByRole("searchbox").fill("ris");
  await page.getByRole("link", { name: "Gryta 13" }).scrollIntoViewIfNeeded();
  const place = await page.evaluate(() => window.scrollY);
  expect(place).toBeGreaterThan(300);
  await follow(page, "Gryta 13");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  for (const goBack of [() => phoneBack(page), () => page.getByRole("link", { name: "Tillbaka till Våra recept" }).click()]) {
    await goBack();
    await expectTitle(page, "Våra recept");
    await expect(page.getByRole("button", { name: "Egna" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("searchbox")).toHaveValue("ris");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(place);
    await follow(page, "Gryta 13");
  }
});

test("BR-13-A bakåt från ett osparat recept frågar först, och bara om något är skrivet", async ({ page }) => {
  await start(page, { recipes: 0 });
  await follow(page, "Våra recept");
  await follow(page, "Skriv ett eget recept", "Nytt recept");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");

  await follow(page, "Skriv ett eget recept", "Nytt recept");
  await page.getByLabel("Titel").fill("Halvklar");
  await phoneBack(page);
  await expect(question(page)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await press(page, "Stanna kvar");
  await expect(page.getByLabel("Titel")).toHaveValue("Halvklar");
  await expect(page).toHaveURL(/vara-recept\/nytt$/);
  await page.getByRole("link", { name: "Avbryt" }).click();
  await press(page, "Lämna");
  await expectTitle(page, "Våra recept");
  await phoneBack(page);
  await expectTitle(page, "Veckans val");
});

test("BR-13-A ett sparat formulär ligger inte kvar bakom receptet", async ({ page }) => {
  await start(page, { recipes: 1 });
  await follow(page, "Våra recept");
  await follow(page, "Gryta 01");
  await follow(page, "Ändra receptet");
  await page.getByLabel("Titel").fill("Gryta med ris");
  await press(page, "Spara i Våra recept");
  await expectTitle(page, "Gryta med ris");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
  await expect(page.getByRole("link", { name: "Gryta med ris" })).toBeVisible();

  await follow(page, "Skriv ett eget recept", "Nytt recept");
  for (const [label, text] of [["Titel", "Soppa"], ["Tid i minuter", "20"], ["Portioner", "2"], ["Lägg till en ingrediens", "2 dl ris"]] as const) {
    await page.getByLabel(label).fill(text);
  }
  await press(page, "Spara i Våra recept");
  await expectTitle(page, "Soppa");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
});

test("BR-13-A osparade anteckningar frågar också, åt båda hållen", async ({ page }) => {
  await start(page, { recipes: 1 });
  await follow(page, "Våra recept");
  await follow(page, "Gryta 01");
  await page.getByLabel("Egna anteckningar").fill("dubbel sats");
  await page.getByRole("link", { name: "Ändra receptet" }).click();
  await press(page, "Stanna kvar");
  await expect(page.getByLabel("Egna anteckningar")).toHaveValue("dubbel sats");
  await press(page, "Spara anteckningar");
  await expect(page.getByText("Anteckningarna är sparade.")).toBeVisible();
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
});

test("BR-13-A en länk rakt in till ett recept leder vidare till Våra recept och Veckan, även efter omladdning", async ({ page }) => {
  const [id] = await start(page, { recipes: 1 });
  await page.goto(`vara-recept/${id}`);
  await page.reload();
  await expectTitle(page, "Gryta 01");
  await follow(page, "Tillbaka till Våra recept", "Våra recept");
  await follow(page, "Veckan", "Veckans val");
  await page.goto(`vara-recept/${id}/andra`);
  await expectTitle(page, "Ändra receptet");
  await follow(page, "Avbryt", "Gryta 01");
});

test("BR-13-A bakåt från granskningen av en länk leder till Våra recept, och omladdning behåller receptet", async ({ page }) => {
  await start(page, { recipes: 0 });
  await follow(page, "Våra recept");
  const json = { title: "Linsgryta", minutes: 20, servings: 4, url: "https://www.exempel.se/linsgryta", ingredients: [{ original: "2 dl linser", confident: true, item: "linser", amount: 2, unit: "dl", notes: [] }] };
  await page.route("**/functions/v1/importera-recept", (route) => route.fulfill({ json, headers: { "access-control-allow-origin": "*" } }));
  await page.getByLabel("Klistra in länken").fill(json.url);
  await press(page, "Hämta");
  await expectTitle(page, "Stämmer det här?");
  await page.reload();
  await expect(page.getByLabel("Titel")).toHaveValue("Linsgryta");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
});
