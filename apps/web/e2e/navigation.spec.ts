import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountWithHousehold, password, signIn } from "./accounts";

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
const expectTitle = (page: Page, title: string | RegExp) => expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
const follow = async (page: Page, link: string, title: string | RegExp = link) => {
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
  await follow(page, "Veckan", /^Vecka \d+/);
  await follow(page, "Våra recept");
  await follow(page, "Gryta 01");
  await follow(page, "Tillbaka till Våra recept", "Våra recept");
  await phoneBack(page);
  await expectTitle(page, /^Vecka \d+/);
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
  await expectTitle(page, /^Vecka \d+/);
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
  for (const leave of [() => page.getByRole("link", { name: "Ändra receptet" }).click(), () => phoneBack(page)]) {
    await leave();
    await press(page, "Stanna kvar");
  }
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
  await follow(page, "Veckan", /^Vecka \d+/);
  await page.goto(`vara-recept/${id}/andra`);
  await expectTitle(page, "Ändra receptet");
  await follow(page, "Avbryt", "Gryta 01");
});

test("BR-13-A ett dubbeltryck på bakåt går bara ett steg", async ({ page }) => {
  await start(page, { recipes: 1 });
  await follow(page, "Våra recept");
  await follow(page, "Gryta 01");
  await page.getByRole("link", { name: "Tillbaka till Våra recept" }).dblclick();
  await expectTitle(page, "Våra recept");
  // Time enough for a second step.
  await page.waitForTimeout(300);
  await expectTitle(page, "Våra recept");
});

test("BR-13-A gamla och felskrivna adresser leder till Våra recept", async ({ page }) => {
  await start(page, { recipes: 1 });
  for (const path of ["vara-recept/", "vara-recept/granska"]) {
    await page.goto(path);
    await expectTitle(page, "Våra recept");
    await expect(page).toHaveURL(/vara-recept$/);
  }
});

test("BR-8-C ett annat konto ser aldrig recepten från kontot före, även om det loggades ut i en annan flik", async ({ page, context }) => {
  await start(page, { recipes: 1 });
  await follow(page, "Våra recept");
  await expect(page.getByRole("link", { name: "Gryta 01" })).toBeVisible();
  const other = await context.newPage();
  await other.goto("");
  await other.getByRole("button", { name: "Logga ut" }).click();
  await page.getByLabel("E-postadress").fill((await createAccountWithHousehold()).email);
  await page.getByLabel("Lösenord").fill(password);
  await page.route("**/rest/v1/recipes*", () => {});
  await page.getByRole("button", { name: "Logga in" }).click();
  await expect(page.getByText("Hämtar recepten.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Gryta 01" })).toHaveCount(0);
});

test("BR-13-A ett borttaget recept är borta ur listan även när den inte går att hämta, och en gammal lista säger till", async ({ page, context }) => {
  await start(page, { recipes: 2 });
  await follow(page, "Våra recept");
  await follow(page, "Gryta 01");
  await context.setOffline(true);
  await follow(page, "Tillbaka till Våra recept", "Våra recept");
  await expect(page.getByRole("alert")).toHaveText("Vi når inte servern. Listan kan vara gammal.");
  await expect(page.getByRole("link", { name: "Gryta 02" })).toBeVisible();
  await context.setOffline(false);
  await follow(page, "Gryta 01");
  await page.route("**/rest/v1/recipes*", (route) => (route.request().method() === "GET" ? undefined : route.continue()));
  await press(page, "Ta bort receptet");
  await press(page, "Ta bort");
  await expectTitle(page, "Våra recept");
  await expect(page.getByText("Hämtar recepten.")).toBeVisible();
});

test("BR-11-B en hämtning som blir klar när man har öppnat något annat stör inte", async ({ page }) => {
  await start(page, { recipes: 1 });
  await follow(page, "Våra recept");
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/functions/v1/importera-recept", async (route) => {
    await answered;
    await route.fulfill({ json: { title: "Sen", minutes: 1, servings: 1, url: "https://www.exempel.se/", ingredients: [] }, headers: { "access-control-allow-origin": "*" } });
  });
  await page.getByLabel("Klistra in länken").fill("https://www.exempel.se/");
  await press(page, "Hämta");
  await follow(page, "Gryta 01");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
  const late = page.waitForResponse("**/functions/v1/importera-recept");
  answer();
  await late;
  await page.waitForTimeout(300);
  await expectTitle(page, "Våra recept");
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
