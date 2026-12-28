import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountWithHousehold, openTab, password, signIn, tabs } from "./accounts";
import { addSheet, fetchLink, writeOwn } from "./add-recipe";

/** Signed in at Hem, with recipes called Gryta 01 and so on. */
async function start(page: Page, { recipes }: { recipes: number }) {
  const account = await createAccountWithHousehold();
  const ids = Array.from({ length: recipes }, () => randomUUID());
  for (const [index, id] of ids.entries()) {
    const recipe = { id, title: `Gryta ${String(index + 1).padStart(2, "0")}`, minutes: 20, servings: 4, own_steps: null, ingredients: [{ original: "2 dl ris", status: "clear", item: "ris", amount: 2, unit: "dl" }] };
    const response = await callSupabase("/rest/v1/rpc/save_own_recipe", { method: "POST", body: JSON.stringify(recipe) }, account.token);
    expect(response.ok).toBe(true);
  }
  await signIn(page, account, "");
  return ids;
}
const expectTitle = (page: Page, title: string | RegExp) => expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
const follow = async (page: Page, link: string, title: string | RegExp = link) => {
  await page.getByRole("link", { name: link }).click();
  await expectTitle(page, title);
};
const home = "Vad vill ni äta i veckan?";
const openRecipes = async (page: Page) => {
  await openTab(page, "Recept");
  await expectTitle(page, "Våra recept");
};
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const question = (page: Page) => page.getByRole("dialog", { name: "Lämna utan att spara?" });
/** The phone's own back. Not page.goBack, which waits for a page that may not come. */
const phoneBack = (page: Page) => page.evaluate(() => void setTimeout(() => history.back()));

test("BR-13-A bakåt leder till Våra recept och sedan Hem, hur många recept man än har öppnat, utan att appen laddas om", async ({ page }) => {
  await start(page, { recipes: 2 });
  await page.evaluate(() => Object.assign(window, { isSameLoad: true }));
  await openRecipes(page);
  await follow(page, "Gryta 01");
  await follow(page, "Tillbaka till Våra recept", "Våra recept");
  await follow(page, "Gryta 02");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
  await openTab(page, "Hem");
  await expectTitle(page, home);
  await openRecipes(page);
  await follow(page, "Gryta 01");
  await follow(page, "Tillbaka till Våra recept", "Våra recept");
  await phoneBack(page);
  await expectTitle(page, home);
  expect(await page.evaluate(() => "isSameLoad" in window)).toBe(true);
  // Nothing of the app is left below Hem.
  await phoneBack(page);
  await expect(page).not.toHaveURL(/vara-recept/);
});

test("BR-13-A fliken, sökningen och platsen i listan är kvar efter ett recept", async ({ page }) => {
  await start(page, { recipes: 14 });
  await openRecipes(page);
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
  await openRecipes(page);
  await writeOwn(page);
  await expectTitle(page, "Nytt recept");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");

  await writeOwn(page);
  await expectTitle(page, "Nytt recept");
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
  await expectTitle(page, home);
});

test("BR-13-A ett sparat formulär ligger inte kvar bakom receptet", async ({ page }) => {
  await start(page, { recipes: 1 });
  await openRecipes(page);
  await follow(page, "Gryta 01");
  await follow(page, "Ändra receptet");
  await page.getByLabel("Titel").fill("Gryta med ris");
  await press(page, "Spara i Våra recept");
  await expectTitle(page, "Gryta med ris");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
  await expect(page.getByRole("link", { name: "Gryta med ris" })).toBeVisible();

  await writeOwn(page);
  await expectTitle(page, "Nytt recept");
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
  await openRecipes(page);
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

test("BR-13-A en länk rakt in till ett recept leder vidare till Våra recept och Hem, även efter omladdning", async ({ page }) => {
  const [id] = await start(page, { recipes: 1 });
  await page.goto(`vara-recept/${id}`);
  await page.reload();
  await expectTitle(page, "Gryta 01");
  await follow(page, "Tillbaka till Våra recept", "Våra recept");
  await openTab(page, "Hem");
  await expectTitle(page, home);
  await page.goto(`vara-recept/${id}/andra`);
  await expectTitle(page, "Ändra receptet");
  await follow(page, "Avbryt", "Gryta 01");
});

test("BR-13-A ett dubbeltryck på bakåt går bara ett steg", async ({ page }) => {
  await start(page, { recipes: 1 });
  await openRecipes(page);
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
  await openRecipes(page);
  await expect(page.getByRole("link", { name: "Gryta 01" })).toBeVisible();
  const other = await context.newPage();
  await other.goto("");
  await openTab(other, "Hushåll");
  await other.getByRole("link", { name: "Min profil" }).click();
  await other.getByRole("button", { name: "Logga ut" }).click();
  await page.getByLabel("E-postadress").fill((await createAccountWithHousehold()).email);
  await page.getByLabel("Lösenord").fill(password);
  await page.route("**/rest/v1/recipes*", () => {});
  await page.getByRole("button", { name: "Logga in" }).click();
  await expect(page.getByText("Hämtar recepten.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Gryta 01" })).toHaveCount(0);
});

test("BR-8-C utloggning i en annan flik visar inloggningen även när meddelandet kommer före ändringen i lagringen", async ({ page, context }) => {
  await signIn(page, await createAccountWithHousehold());
  const other = await context.newPage();
  // On the same site, but without the app, so that the test decides the order.
  await other.goto("manifest.webmanifest");
  // Opened after the app's own channel, so the app has heard it first.
  await page.evaluate(() => void (new BroadcastChannel("veckokassen-auth").onmessage = () => (document.title = "told")));
  await other.evaluate(() => new BroadcastChannel("veckokassen-auth").postMessage({ event: "SIGNED_OUT", session: null }));
  await expect(page).toHaveTitle("told");
  await expect(tabs(page)).toBeVisible();
  await other.evaluate(() => localStorage.removeItem("veckokassen-auth"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Logga in");
});

test("BR-13-A ett borttaget recept är borta ur listan även när den inte går att hämta, och en gammal lista säger till", async ({ page, context }) => {
  await start(page, { recipes: 2 });
  await openRecipes(page);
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
  await openRecipes(page);
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/functions/v1/importera-recept", async (route) => {
    await answered;
    await route.fulfill({ json: { title: "Sen", minutes: 1, servings: 1, url: "https://www.exempel.se/", ingredients: [] }, headers: { "access-control-allow-origin": "*" } });
  });
  await fetchLink(page, "https://www.exempel.se/");
  await addSheet(page).getByRole("button", { name: "Stäng" }).click();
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
  await openRecipes(page);
  const json = { title: "Linsgryta", minutes: 20, servings: 4, url: "https://www.exempel.se/linsgryta", ingredients: [{ original: "2 dl linser", confident: true, item: "linser", amount: 2, unit: "dl", notes: [] }] };
  await page.route("**/functions/v1/importera-recept", (route) => route.fulfill({ json, headers: { "access-control-allow-origin": "*" } }));
  await fetchLink(page, json.url);
  await expectTitle(page, "Stämmer det här?");
  await page.reload();
  await expect(page.getByLabel("Titel")).toHaveValue("Linsgryta");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
});

test("BR-14-A bakåt från en flik leder till Hem, hur många flikar man än har öppnat", async ({ page }) => {
  await start(page, { recipes: 0 });
  await page.evaluate(() => Object.assign(window, { isSameLoad: true }));
  for (const [tab, title] of [["Recept", "Våra recept"], ["Lista", "Inköpslista"], ["Hushåll", "Vårt hushåll"], ["Hushåll", "Vårt hushåll"]] as const) {
    await openTab(page, tab);
    await expectTitle(page, title);
  }
  await phoneBack(page);
  await expectTitle(page, home);
  expect(await page.evaluate(() => "isSameLoad" in window)).toBe(true);
});

test("BR-14-A en flik från en skärm längre ner börjar om från Hem", async ({ page }) => {
  await start(page, { recipes: 0 });
  await follow(page, "Planera veckan");
  await follow(page, "Hitta recept", /^Vad blir det vecka/);
  await follow(page, "Till inköpslistan", "Inköpslista");
  await phoneBack(page);
  await expectTitle(page, /^Vad blir det vecka/);
  await follow(page, "Till inköpslistan", "Inköpslista");
  await openRecipes(page);
  await phoneBack(page);
  // The recipes that were suggested are the week now, so the title is a dish.
  await expect(page).toHaveURL(/\/veckokassen\/$/);
  await expect(tabs(page).locator("[aria-current=page]")).toHaveText("Hem");
});

test("BR-14-A bakåt från en delad länk leder uppåt i appen till Hem, även efter omladdning", async ({ page }) => {
  const [id] = await start(page, { recipes: 1 });
  await page.goto(`vara-recept/${id}`);
  await page.reload();
  await expectTitle(page, "Gryta 01");
  await phoneBack(page);
  await expectTitle(page, "Våra recept");
  await phoneBack(page);
  await expectTitle(page, home);
  await page.goto("butiker/varor");
  await expectTitle(page, "Koppla varorna");
  for (const title of ["Våra butiker", "Vårt hushåll", home]) {
    await phoneBack(page);
    await expectTitle(page, title);
  }
});

test("BR-14-A en flik frågar innan ett recept som inte är sparat lämnas", async ({ page }) => {
  await start(page, { recipes: 0 });
  await openRecipes(page);
  await writeOwn(page);
  await expectTitle(page, "Nytt recept");
  await page.getByLabel("Titel").fill("Gryta");
  await openTab(page, "Lista");
  await expect(question(page)).toBeVisible();
  await press(page, "Lämna");
  await expectTitle(page, "Inköpslista");
  await phoneBack(page);
  await expectTitle(page, home);
});
