import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { callSupabase, chooseStartTab, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, createHousehold, openTab, password, signIn, tabs } from "./accounts";
import { goTo, title } from "./open-list";
import { skipWelcome } from "./skip-welcome";
import { answerStartTab } from "./start-tab";
import { showWholePage } from "./whole-page";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const startTab = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const members = (page: Page) => page.getByRole("list", { name: "Medlemmar" }).getByRole("listitem");
const openProfile = async (page: Page, account: { email: string }) => {
  await signIn(page, account, "familj");
  await goTo(page, "Min profil");
  await expect(title(page)).toHaveText("Min profil");
};
const saveName = async (page: Page, name: string) => {
  await page.getByLabel("Namn").fill(name);
  await page.getByLabel("Namn").press("Enter");
  await expect(page.getByText("Namnet är sparat.")).toBeVisible();
};
/** As from the icon on the phone: a new page at the start address. */
const openApp = async (page: Page) => {
  const opened = await page.context().newPage();
  await opened.goto("");
  return opened;
};
/** Tries again, since the choice may not be saved yet. */
const expectAppOpensOn = (page: Page, shown: string) =>
  expect(async () => {
    const opened = await openApp(page);
    await expect(title(opened)).toHaveText(shown, { timeout: 1000 });
    await opened.close();
  }).toPass();
const expectNotSaved = (page: Page) => expect(page.getByRole("alert")).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
const newPhone = async (browser: Browser) => (await browser.newContext()).newPage();
const expectNewPhoneOpensOn = async (browser: Browser, account: { email: string }, shown: string) => {
  const phone = await newPhone(browser);
  await signIn(phone, account, "");
  await expect(title(phone)).toHaveText(shown);
};
const changePassword = async (page: Page) => {
  await page.getByLabel("Nuvarande lösenord").fill(password);
  await page.getByLabel("Nytt lösenord").fill("ett nytt lösenord");
  await press(page, "Byt lösenord");
};
const expectAccessible = async (page: Page) => {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("a:visible, button:visible, input:visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await page.setViewportSize({ width: 390, height: 844 });
};
const signInStatus = async (email: string, secret: string) => (await callSupabase("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password: secret }) })).status;

test("BR-19-A hushållet ser namnet i stället för Vuxen 1, och utan namn visas det som förut", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const other = await createAccountInHouseholdOf(account);
  await openProfile(page, account);
  await saveName(page, "  Alex ");
  const phone = await newPhone(browser);
  await signIn(phone, other, "familj");
  await expect(members(phone)).toHaveText(["AlexÄgare", "Vuxen 2Du"]);
  await page.reload();
  await expect(page.getByLabel("Namn")).toHaveValue("Alex");
  await saveName(page, "");
  await phone.reload();
  await expect(members(phone)).toHaveText(["Vuxen 1Ägare", "Vuxen 2Du"]);
});

for (const [way, leave] of [
  ["en länk", (page: Page) => page.getByRole("banner").getByRole("link", { name: "Hushåll" }).click()],
  ["mobilens bakåt", (page: Page) => page.evaluate(() => void setTimeout(() => history.back()))],
] as const) {
  test(`BR-19-A namnet sparas när man går vidare med ${way}`, async ({ page }) => {
    await openProfile(page, await createAccountWithHousehold());
    const saved = page.waitForResponse("**/rpc/save_my_name");
    await page.getByLabel("Namn").fill("Alex");
    await leave(page);
    await expect(title(page)).toHaveText("Vårt hushåll");
    await saved;
    await page.reload();
    await expect(members(page)).toHaveText(["AlexDu, ägare"]);
  });
}

test("BR-19-A utan nät säger profilen att det inte sparades, och valet går tillbaka", async ({ page, context }) => {
  await openProfile(page, await createAccountWithHousehold());
  await expect(page.getByLabel("Namn")).toBeVisible();
  await context.setOffline(true);
  await startTab(page, "Lista").click();
  await expectNotSaved(page);
  await expect(startTab(page, "Hem")).toBeChecked();
  await page.getByLabel("Namn").fill("Alex");
  await page.getByLabel("Namn").press("Enter");
  await expectNotSaved(page);
  await expect(page.getByLabel("Namn")).toHaveValue("Alex");
  await context.setOffline(false);
  await saveName(page, "Alex");
});

test("BR-19-A när profilen inte går att nå säger skärmen det, och det går att logga ut", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "familj");
  await page.route("**/rest/v1/members*", (route) => route.fulfill({ status: 400 }));
  await goTo(page, "Min profil");
  await expect(page.getByRole("alert")).toHaveText("Vi når inte din profil. Kontrollera nätet och försök igen.");
  await press(page, "Logga ut");
  await expect(title(page)).toHaveText("Logga in");
});

test("BR-19-A man byter lösenord med det nuvarande och ett nytt", async ({ page }) => {
  const { email, refreshToken } = await createAccountWithHousehold();
  await openProfile(page, { email });
  await goTo(page, "Byt lösenord");
  const current = page.getByLabel("Nuvarande lösenord");
  const next = page.getByLabel("Nytt lösenord");
  await expect(current).toHaveAttribute("autocomplete", "current-password");
  await expect(next).toHaveAttribute("autocomplete", "new-password");
  for (const [before, after, problem] of [
    [password, "123456789", "Lösenordet behöver minst 10 tecken."],
    [password, "å".repeat(37), "Lösenordet är för långt. Välj ett kortare."],
    ["", "ett nytt lösenord", "Det nuvarande lösenordet stämmer inte."],
    ["fel lösenord här", "ett nytt lösenord", "Det nuvarande lösenordet stämmer inte."],
    [password, password, "Det nya lösenordet är samma som det gamla. Välj ett annat."],
  ] as const) {
    await current.fill(before);
    await next.fill(after);
    await press(page, "Byt lösenord");
    await expect(page.getByRole("alert")).toHaveText(problem);
  }
  expect(await signInStatus(email, password)).toBe(200);
  await current.fill(password);
  await next.fill("ett nytt lösenord");
  await press(page, "Byt lösenord");
  await expect(page.getByText("Lösenordet är bytt. På dina andra enheter behöver du logga in igen.")).toBeVisible();
  await expect(current).toHaveValue("");
  expect(await signInStatus(email, password)).toBe(400);
  expect(await signInStatus(email, "ett nytt lösenord")).toBe(200);
  // The session from when the account was created, as on another phone.
  expect((await callSupabase("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: refreshToken }) })).status).toBe(400);
  // Still signed in here.
  await page.reload();
  await expect(title(page)).toHaveText("Byt lösenord");
});

test("BR-19-A när svaret på lösenordsbytet försvinner säger appen att det kan vara bytt", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "profil/losenord");
  await page.route("**/auth/v1/user*", (route) => (route.request().method() === "PUT" ? route.abort() : route.continue()));
  await changePassword(page);
  await expect(page.getByRole("alert")).toHaveText("Vi fick inget svar, så lösenordet kan vara bytt. Prova det nya som nuvarande lösenord.");
});

test("BR-19-A utan nät säger lösenordsbytet vad som är fel", async ({ page, context }) => {
  await signIn(page, await createAccountWithHousehold(), "profil/losenord");
  await context.setOffline(true);
  await changePassword(page);
  await expect(page.getByRole("alert")).toHaveText("Vi når inte servern. Kontrollera nätet och försök igen.");
});

test("BR-14-D den som väljer Lista får appen öppnad på listan, även utan nät, tills hen ändrar valet", async ({ page, context }) => {
  await openProfile(page, await createAccountWithHousehold());
  await startTab(page, "Lista").click();
  await expect(startTab(page, "Lista")).toBeChecked();
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await expectAppOpensOn(page, "Inköpslista");

  await context.setOffline(true);
  const offline = await openApp(page);
  await expect(tabs(offline).locator("[aria-current=page]")).toHaveText("Lista");
  await context.setOffline(false);
  // The tab still leads to Hem, and stays there when the app is loaded again.
  await openTab(offline, "Hem");
  await offline.reload();
  await expect(title(offline)).toHaveText("Vad vill ni äta i veckan?");
  await expect(tabs(offline).locator("[aria-current=page]")).toHaveText("Hem");

  await page.reload();
  const saved = page.waitForResponse("**/rpc/save_my_start_tab");
  await startTab(page, "Hem").click();
  await saved;
  await expectAppOpensOn(page, "Vad vill ni äta i veckan?");
});

test("BR-14-D valet är personligt och följer med till en ny mobil", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const other = await createAccountInHouseholdOf(account);
  await chooseStartTab(account, "list");
  await signIn(page, account, "");
  await expect(title(page)).toHaveText("Inköpslista");
  await expectNewPhoneOpensOn(browser, other, "Vad vill ni äta i veckan?");
  // A link still opens what it leads to.
  await page.goto("vara-recept");
  await expect(title(page)).toHaveText("Våra recept");
});

test("BR-14-D den som går med får frågan en gång, också med en ny mobil", async ({ page, context, browser }) => {
  const owner = await createAccountWithHousehold();
  const { code } = await (await callSupabase("/rest/v1/rpc/create_invite", { method: "POST" }, owner.token)).json();
  const account = await createAccount();
  await signIn(page, account, "");
  await page.getByLabel("Kod").fill(code);
  await press(page, "Gå med i hushållet");
  await skipWelcome(page);
  await expect(title(page)).toHaveText("Var ska appen öppnas?");
  await expect(page).toHaveScreenshot("start-tab.png");
  await expectAccessible(page);
  await page.reload();
  await skipWelcome(page);
  await expect(title(page)).toHaveText("Var ska appen öppnas?");
  await context.setOffline(true);
  await answerStartTab(page, "Lista");
  await expectNotSaved(page);
  await context.setOffline(false);
  await answerStartTab(page, "Lista");
  await expect(title(page)).toHaveText("Inköpslista");
  await expectNewPhoneOpensOn(browser, account, "Inköpslista");
});

test("BR-14-D den som startade hushållet får inte frågan", async ({ page }) => {
  const account = await createAccount();
  createHousehold(account);
  const loaded = page.waitForResponse("**/rest/v1/members*");
  await signIn(page, account, "");
  await loaded;
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
});

test("BR-19-D samma text om uppgifterna syns i profilen och när kontot skapas", async ({ page }) => {
  const about = "Vi sparar din e-postadress, ditt namn och det ni skriver in i appen, till exempel recept, barnens åldrar, allergier, planering och inköp. Slår du på notiser sparar vi också mobilens adress för dem. Den som driver appen kan komma åt databasen, men inte se ditt lösenord.";
  await page.goto("");
  await expect(page.getByText(about)).toHaveCount(0);
  await press(page, "Skapa konto");
  await expect(page.getByText(about)).toBeVisible();
  await openProfile(page, await createAccountWithHousehold());
  await press(page, "Om dina uppgifter");
  await expect(page.getByRole("dialog", { name: "Om dina uppgifter" })).toContainText(about);
  await expectAccessible(page);
});

test("BR-13-A Min profil och Byt lösenord ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  await openProfile(page, await createAccountWithHousehold());
  await page.getByLabel("Namn").fill("Alex");
  await page.getByLabel("Namn").blur();
  await expect(page.getByText("Namnet är sparat.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Namn")).toHaveValue("Alex");
  await showWholePage(page);
  await expect(page).toHaveScreenshot("profile.png");
  await expectAccessible(page);
  await goTo(page, "Byt lösenord");
  await expect(title(page)).toHaveText("Byt lösenord");
  await expect(page).toHaveScreenshot("password.png");
  await expectAccessible(page);
});
