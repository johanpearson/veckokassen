import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, fillAndSignIn, signIn } from "./accounts";

const imported = {
  title: "Halloumi med kikärter",
  source_url: "https://www.exempel.se/recept/halloumi",
  minutes: 25,
  servings: 4,
  ingredients: [
    { original: "400 g halloumi", status: "clear", item: "halloumi", amount: 400, unit: "g" },
    { original: "½ dl olivolja, gärna kallpressad", status: "clear", item: "olivolja", amount: 0.5, unit: "dl" },
    // The household has put it right, but the parser did not understand it.
    { original: "en rejäl näve bladpersilja", status: "clear", item: "bladpersilja", amount: 1, unit: "näve" },
  ],
};
async function openCheck(page: Page) {
  const account = await createAccountWithHousehold();
  const response = await callSupabase("/rest/v1/rpc/save_recipe", { method: "POST", body: JSON.stringify(imported) }, account.token);
  expect(response.ok).toBe(true);
  await signIn(page, account);
  await page.getByRole("link", { name: "Stickprov" }).click();
  await expectTitle(page, "Stickprov");
  return account;
}
const expectTitle = (page: Page, title: string | RegExp) => expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
const group = (page: Page, name: string) => page.getByRole("region", { name });
async function markHalloumiAndSave(page: Page) {
  await page.getByRole("button", { name: "Fel: 400 g halloumi" }).click();
  await page.getByRole("button", { name: "Spara, resten är rätt" }).click();
  // On to the next one that is left, which is from the starter pack.
  await expect(page.getByRole("button", { name: "Allt är rätt" })).toBeVisible();
}
async function saveAsRight(page: Page) {
  await page.getByRole("link", { name: imported.title }).click();
  await page.getByRole("button", { name: "Allt är rätt" }).click();
  await expect(page.getByRole("link", { name: "exempel.se" })).toHaveCount(0);
}
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("BR-11-D ett importerat recept granskas rad för rad, och resultatet syns för hela hushållet men inte för andra", async ({ page, browser }) => {
  const account = await openCheck(page);
  await expect(group(page, "Från nätet")).toContainText("0 av 1 granskade");
  await expect(group(page, "Startpaketet")).toContainText("0 av 40 granskade");
  await page.getByRole("link", { name: imported.title }).click();
  await expectTitle(page, imported.title);
  await expect(page.getByRole("link", { name: "exempel.se" })).toHaveAttribute("href", imported.source_url);
  await expect(page.getByRole("listitem")).toHaveText([
    "400 g halloumi400 g halloumiFel",
    "½ dl olivolja, gärna kallpressad0,5 dl olivoljaKommentar: gärna kallpressadFel",
    "en rejäl näve bladpersiljaOsäker",
  ]);
  await markHalloumiAndSave(page);
  await page.evaluate(() => history.back());
  await expectTitle(page, "Stickprov");
  await expect(group(page, "Från nätet")).toContainText("1 av 1 granskade33 % rätt, 1 fel utan märkning, 1 osäker radAllt är granskat, men färre än 95 procent är rätt.1 recept från 1 sajt. Det behövs minst 10 recept från olika sajter.");
  await expect(group(page, "Från nätet")).toContainText("400 g halloumi");
  await expect(group(page, "Från nätet")).toContainText("Osäkra raderen rejäl näve bladpersilja");

  const family = await browser.newPage();
  await signIn(family, await createAccountInHouseholdOf(account));
  await family.goto("stickprov");
  await expect(group(family, "Från nätet")).toContainText("1 av 1 granskade");
  const other = await browser.newPage();
  await signIn(other, await createAccountWithHousehold());
  await other.goto("stickprov");
  await expect(group(other, "Från nätet")).toContainText("Inga än.");
});

test("BR-11-D granskningen går att ändra, frågar innan markeringar försvinner och tål avbrott i nätet", async ({ page, context }) => {
  await openCheck(page);
  await page.getByRole("link", { name: imported.title }).click();
  const wrong = page.getByRole("button", { name: "Fel: 400 g halloumi" });
  await wrong.click();
  await page.getByRole("link", { name: "Tillbaka till Stickprov" }).click();
  await page.getByRole("button", { name: "Stanna kvar" }).click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Spara, resten är rätt" }).click();
  await expect(page.getByRole("status")).toHaveText("Granskningen sparades inte. Kontrollera nätet och försök igen.", { timeout: 12_000 });
  await context.setOffline(false);
  await page.getByRole("button", { name: "Spara, resten är rätt" }).click();
  await expect(wrong).toHaveCount(0);

  await page.goto("stickprov");
  await page.getByRole("link", { name: imported.title }).click();
  await expect(wrong).toHaveAttribute("aria-pressed", "true");
  await wrong.click();
  await page.getByRole("button", { name: "Allt är rätt" }).click();
  await expect(wrong).toHaveCount(0);
  await page.goto("stickprov");
  await expect(group(page, "Från nätet")).toContainText("66 % rätt, 0 fel utan märkning, 1 osäker rad");
});

test("BR-11-D ett recept som tolkas på ett nytt sätt sedan granskningen ska granskas igen", async ({ page }) => {
  const account = await openCheck(page);
  await saveAsRight(page);
  // As if the parser understood none of the rows when the recipe was checked.
  const response = await callSupabase("/rest/v1/recipe_checks?unsure=eq.1", { method: "PATCH", body: JSON.stringify({ unsure: 2, wrong: ["400 g halloumi"] }) }, account.token);
  expect(response.ok).toBe(true);
  await page.goto("stickprov");
  await expect(group(page, "Från nätet")).toContainText("0 av 1 granskade");
  await expect(group(page, "Från nätet")).toContainText("Appen tolkar nu fler rader. Öppna recepten där det står Granska igen.");
  await expect(page.getByRole("listitem").filter({ hasText: imported.title })).toHaveText(`${imported.title}Granska igen`);
  await expect(group(page, "Från nätet")).not.toContainText("Fel utan märkning");
  await page.getByRole("link", { name: imported.title }).click();
  await page.getByRole("button", { name: "Fel: 400 g halloumi" }).click();
  await page.getByRole("button", { name: "Allt är rätt" }).click();
  await expect(page.getByRole("link", { name: "exempel.se" })).toHaveCount(0);
  await page.goto("stickprov");
  await expect(group(page, "Från nätet")).toContainText("1 av 1 granskade");
});

test("BR-11-D den som inte har sett en annans granskning skriver inte över den", async ({ page, browser }) => {
  const account = await openCheck(page);
  const family = await browser.newPage();
  await signIn(family, await createAccountInHouseholdOf(account));
  await family.goto("stickprov");
  await expectTitle(family, "Stickprov");
  await page.getByRole("link", { name: imported.title }).click();
  await markHalloumiAndSave(page);

  await family.getByRole("link", { name: imported.title }).click();
  await family.getByRole("button", { name: "Allt är rätt" }).click();
  await expect(family.getByRole("status")).toHaveText("Receptet är redan granskat. Ladda om sidan så ser du resultatet.");
  await family.reload();
  await expect(family.getByRole("button", { name: "Fel: 400 g halloumi" })).toHaveAttribute("aria-pressed", "true");
});

test("BR-8-C utan inloggning eller hushåll finns inget stickprov", async ({ page }) => {
  await page.goto("stickprov");
  await expectTitle(page, "Logga in");
  await fillAndSignIn(page, await createAccount());
  await expectTitle(page, "Inget hushåll än");
});

test("BR-13-A stickprovet ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  await openCheck(page);
  await expectNoAxeErrors(page);
  await expect(page).toHaveScreenshot("check-list.png");
  await page.getByRole("link", { name: imported.title }).click();
  await page.getByRole("button", { name: "Fel: 400 g halloumi" }).click();
  await expectNoAxeErrors(page);
  await expect(page).toHaveScreenshot("check-recipe.png");
  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const button of await page.getByRole("button").all()) expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
