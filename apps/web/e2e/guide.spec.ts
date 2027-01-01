import { type Browser, expect, type Page, test } from "@playwright/test";
import { type Account, callFunction, callSupabase, chooseStartTab, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, leaveGuide, letRunApp, newEmail, openTab, signIn, tabs } from "./accounts";
import { title } from "./open-list";
import { showWholePage } from "./whole-page";
import { expectNoAxeErrors, expectToWorkOnPhones } from "./works-on-phones";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const left = (page: Page) => page.getByRole("region", { name: "Kvar att fylla i" });
const rows = (page: Page) => left(page).getByRole("link");
const allergyRow = "Allergier och ogillatNi har inte svarat. Vi döljer inga recept än.";

/** As when somebody has used an invite to a household of their own. */
async function startHousehold({ hasStorePrices = false } = {}) {
  const runner = await createAccountWithHousehold();
  letRunApp(runner);
  const account = await createAccount();
  const { code } = await callFunction("create_household_invite", runner);
  expect(await callFunction("create_household", account, { code, name: `Familjen ${newEmail().slice(0, 8)}` })).toBe("created");
  await chooseStartTab(account, "home");
  if (hasStorePrices) {
    const [household] = await (await callSupabase("/rest/v1/households?select=id", {}, account.token)).json();
    expect(await callFunction("set_store_prices", runner, { household: household.id, is_on: true })).toBe(true);
  }
  return account;
}
const answerFunction = (page: Page, name: string, answer: (body: { url: string }) => { status?: number; json?: object }) =>
  page.route(`**/functions/v1/${name}`, (route) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    return route.fulfill(route.request().method() === "OPTIONS" ? { headers } : { ...answer(route.request().postDataJSON()), headers });
  });
const recipeAt = (url: string, name: string) => ({
  json: { title: name, minutes: 35, servings: 4, url, ingredients: [{ confident: true, original: "600 g laxfilé", item: "laxfilé", amount: 600, unit: "g" }] },
});
async function fetchLink(page: Page, link: string) {
  await page.getByLabel("Klistra in länk").fill(link);
  await press(page, "Hämta");
}
async function openGuide(page: Page, account: Account) {
  await page.goto("");
  await page.getByLabel("E-postadress").fill(account.email);
  await page.getByLabel("Lösenord").fill("tio tecken eller mer");
  await press(page, "Logga in");
  await expect(title(page)).toHaveText("Vilka är ni?");
}
/** The change shows before it is saved. */
async function whenSaved(page: Page, table: string, change: () => Promise<void>) {
  const saved = page.waitForResponse((response) => response.url().includes(`/rest/v1/${table}`) && ["POST", "PATCH"].includes(response.request().method()));
  await change();
  expect((await saved).ok()).toBe(true);
}
async function chooseStore(page: Page) {
  await answerFunction(page, "fraga-primat", () => ({ json: { stores: [{ chain: "ica", storeId: "1", name: "ICA Exempel", isWhole: true, km: 0.6 }] } }));
  await page.getByLabel("Ort eller postnummer").fill("Exempelstad");
  await press(page, "Hitta butiker");
  await whenSaved(page, "stores", () => page.getByRole("checkbox", { name: /ICA Exempel/ }).check());
}
const newPhone = async (browser: Browser) => (await browser.newContext()).newPage();

test("BR-23-A guiden frågar i fyra steg, sparar svaren och slutar med att planera", { tag: "@webkit" }, async ({ page }) => {
  const account = await startHousehold({ hasStorePrices: true });
  await openGuide(page, account);
  await expect(tabs(page)).toHaveCount(0);
  await expect(page.getByText("Steg 1 av 4")).toBeVisible();
  await expect(page.getByRole("button", { name: "Hoppa över" })).toHaveCount(0);
  await page.getByRole("button", { name: "Fler: Barn" }).click();
  await page.getByLabel("Barnets ålder").selectOption("4-9 år");
  await page.getByRole("button", { name: "Färre: Middagar" }).click();
  await page.getByRole("button", { name: "Färre: Middagar" }).click();
  await expect(page).toHaveScreenshot("household.png", { fullPage: true });
  await press(page, "Nästa");

  await expect(title(page)).toHaveText("Vad äter ni inte?");
  await press(page, "Jordnötter");
  await page.getByLabel("Gillar inte").fill("Oliver");
  await press(page, "Lägg till");
  await expect(page).toHaveScreenshot("exclusions.png", { fullPage: true });
  await press(page, "Nästa");

  await expect(title(page)).toHaveText("Vad brukar ni laga?");
  await answerFunction(page, "importera-recept", ({ url }) => recipeAt(url, "Ugnslax med potatis"));
  await fetchLink(page, "https://exempel.se/lax");
  await expect(title(page)).toHaveText("Stämmer det här?");
  await press(page, "Spara i Våra recept");
  await expect(title(page)).toHaveText("Vad brukar ni laga?");
  await expect(page.getByRole("listitem")).toContainText(["Ugnslax med potatis"]);
  await expect(page).toHaveScreenshot("recipes.png", { fullPage: true });
  await press(page, "Nästa");

  await expect(title(page)).toHaveText("Var handlar ni?");
  await chooseStore(page);
  await expect(page).toHaveScreenshot("stores.png", { fullPage: true });
  await press(page, "Klar");

  await expect(title(page)).toHaveText("Nu kan ni planera första veckan");
  await expect(page.getByRole("listitem")).toHaveText([
    "Så här brukar ni ha det2 vuxna, 1 barn och 5 middagar.",
    "Allergier och ogillatJordnötter, oliver. Läs ändå alltid originalreceptet och förpackningen.",
    "Recept ni brukar laga1 recept",
    "ButikICA Exempel. Priserna syns om några dagar.",
  ]);
  await expect(page).toHaveScreenshot("summary.png", { fullPage: true });
  await press(page, "Planera första veckan");
  await expect(title(page)).toHaveText("Planera veckan");
  await expect(page.getByText("2 vuxna, 1 barn")).toBeVisible();

  await page.goto("");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  await expect(left(page)).toHaveCount(0);
});

test("BR-23-B att gå vidare utan att svara om allergier går inte, men att svara senare", async ({ page }) => {
  await openGuide(page, await startHousehold());
  await press(page, "Nästa");
  await expect(title(page)).toHaveText("Vad äter ni inte?");
  await page.getByLabel("Gillar inte").fill("koriander");
  await press(page, "Lägg till");
  await press(page, "Nästa");
  await expect(page.getByRole("alert")).toHaveText("Välj era allergier eller Vi har inga allergier. Vet ni inte än, tryck på Svara senare.");
  await expect(title(page)).toHaveText("Vad äter ni inte?");

  // An allergy takes the old answer away, also after it is gone again.
  const none = page.getByRole("button", { name: "Vi har inga allergier" });
  await none.click();
  await expect(none).toHaveAttribute("aria-pressed", "true");
  await press(page, "Mjölk");
  await expect(none).toHaveCount(0);
  await press(page, "Mjölk");
  await expect(none).toHaveAttribute("aria-pressed", "false");
  await press(page, "Nästa");
  await expect(page.getByRole("alert")).toContainText("Välj era allergier");
  await none.click();
  await press(page, "Nästa");
  await press(page, "Hoppa över");
  await press(page, "Klar");
  await expect(page.getByRole("listitem").nth(1)).toHaveText("Allergier och ogillatInga allergier. Ni gillar inte koriander.");
});

test("BR-23-B en allergi som inte gick att spara blir inte till inga allergier", async ({ page }) => {
  await openGuide(page, await startHousehold());
  await press(page, "Nästa");
  await whenSaved(page, "households", () => press(page, "Vi har inga allergier"));
  await page.route("**/rest/v1/exclusions*", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await press(page, "Ägg");
  await press(page, "Nästa");
  await expect(page.getByText("Valet sparades inte. Kontrollera nätet och försök igen.").first()).toBeVisible();
  await expect(title(page)).toHaveText("Vad äter ni inte?");
  await expect(page.getByRole("button", { name: "Vi har inga allergier" })).toHaveAttribute("aria-pressed", "false");
});

test("BR-23-C en länk som inte går att läsa stoppar inte de andra", async ({ page }) => {
  await openGuide(page, await startHousehold());
  await press(page, "Nästa");
  await press(page, "Svara senare");
  await answerFunction(page, "importera-recept", ({ url }) => (url.endsWith("trasig") ? { status: 422 } : recipeAt(url, url.endsWith("lax") ? "Ugnslax" : "Laxsoppa")));
  await fetchLink(page, "https://exempel.se/lax");
  await expect(page.getByLabel("Titel")).toHaveValue("Ugnslax");
  await press(page, "Spara i Våra recept");
  await fetchLink(page, "https://exempel.se/trasig");
  await expect(page.locator("#link-status")).toHaveText("Vi hittade inget recept på sidan. Prova en annan länk. Du kan skriva in receptet själv sedan, under Recept.");
  await fetchLink(page, "https://exempel.se/soppa");
  await expect(page.getByLabel("Titel")).toHaveValue("Laxsoppa");
  await page.getByRole("link", { name: "Hämta ett annat recept" }).click();
  await fetchLink(page, "https://exempel.se/soppa");
  await press(page, "Spara i Våra recept");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("2 recept sparade.")).toBeVisible();
  await page.getByRole("button", { name: "Ta bort Laxsoppa" }).click();
  await expect(page.getByRole("listitem")).toContainText(["Ugnslax"]);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByText("Laxsoppa är borttaget.")).toBeVisible();
  await press(page, "Ångra");
  await expect(page.getByRole("listitem")).toHaveCount(2);
});

test("BR-23-D utan butikernas priser förklarar guiden de uppskattade", async ({ page }) => {
  await openGuide(page, await startHousehold());
  await press(page, "Nästa");
  await press(page, "Svara senare");
  await press(page, "Hoppa över");
  await expect(title(page)).toHaveText("Priserna är uppskattade");
  await expect(page.getByLabel("Ort eller postnummer")).toHaveCount(0);
  await expect(page).toHaveScreenshot("estimated.png", { fullPage: true });
  await expectToWorkOnPhones(page);
  await press(page, "Klar");
  await expect(page.getByRole("listitem").last()).toHaveText("PriserUppskattade");
  await press(page, "Så funkar appen");
  await expect(page.getByRole("dialog").getByRole("heading", { level: 3 })).toHaveText(["Recepten", "Priserna", "Allergier", "Det ni delar"]);
  await expectNoAxeErrors(page);
  await press(page, "Stäng");
  await press(page, "Bjud in familjen");
  await expect(page.getByRole("heading", { name: "Medlemmar" })).toBeVisible();
});

test("BR-23-E guiden fortsätter på samma steg, och går att backa", async ({ page, browser }) => {
  const account = await startHousehold();
  await openGuide(page, account);
  await page.getByRole("button", { name: "Fler: Vuxna" }).click();
  await press(page, "Nästa");
  await press(page, "Svara senare");
  await expect(title(page)).toHaveText("Vad brukar ni laga?");
  await page.reload();
  await expect(title(page)).toHaveText("Vad brukar ni laga?");
  await press(page, "Tillbaka");
  // Another press on the same step is ignored while the move is saved.
  await expect(title(page)).toHaveText("Vad äter ni inte?");
  await press(page, "Tillbaka");
  await expect(page.getByRole("group", { name: "Vuxna" }).getByRole("status")).toHaveText("3");

  // The family gets the app and not the owner's guide, but is told that nobody has answered about allergies.
  const phone = await newPhone(browser);
  await signIn(phone, await createAccountInHouseholdOf(account), "");
  await expect(title(phone)).toHaveText("Vad vill ni äta i veckan?");
  await expect(rows(phone)).toHaveText([allergyRow]);

  await page.context().setOffline(true);
  await press(page, "Nästa");
  await expect(page.getByRole("alert")).toHaveText("Valet sparades inte. Kontrollera nätet och försök igen.");
  await expect(title(page)).toHaveText("Vilka är ni?");
});

test("BR-23-E en guide som är klar på en annan mobil börjar inte om", async ({ page }) => {
  const account = await startHousehold();
  await openGuide(page, account);
  await leaveGuide(account, "left");
  await press(page, "Nästa");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  await expect(rows(page).first()).toHaveText(allergyRow);
});

test("BR-23-F Hem visar det som är kvar, och allergierna tills någon har svarat", async ({ page }) => {
  const account = await startHousehold({ hasStorePrices: true });
  await leaveGuide(account, "left");
  await signIn(page, account, "");
  await expect(rows(page)).toHaveText([allergyRow, "Recept ni brukar lagaKlistra in länkar till era favoriter.", "ButikVälj var ni handlar."]);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("left.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectToWorkOnPhones(page);
  await press(page, "Stäng listan");
  await expect(rows(page)).toHaveText([allergyRow]);
  await expect(page.getByRole("button", { name: "Stäng listan" })).toHaveCount(0);
  await page.reload();
  await expect(rows(page)).toHaveText([allergyRow]);

  await rows(page).click();
  await expect(title(page)).toHaveText("Vad äter ni inte?");
  await expectToWorkOnPhones(page);
  await whenSaved(page, "households", () => press(page, "Vi har inga allergier"));
  await openTab(page, "Hem");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  await expect(left(page)).toHaveCount(0);
});

test("BR-23-F det som fylls i någon annanstans försvinner ur listan", async ({ page }) => {
  const account = await startHousehold();
  await leaveGuide(account, "left");
  expect((await callSupabase("/rest/v1/exclusions", { method: "POST", body: JSON.stringify({ kind: "allergy", name: "fisk" }) }, account.token)).ok).toBe(true);
  await signIn(page, account, "");
  await expect(rows(page)).toHaveText(["Recept ni brukar lagaKlistra in länkar till era favoriter."]);
  await rows(page).click();
  await expect(title(page)).toHaveText("Våra recept");
});

test("BR-23-G hushåll som fanns före guiden får varken guiden eller listan", async ({ page }) => {
  const asked = page.waitForResponse((response) => response.url().includes("no_allergies"));
  await signIn(page, await createAccountWithHousehold(), "");
  await asked;
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  await expect(left(page)).toHaveCount(0);
});
