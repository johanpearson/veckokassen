import { type Browser, expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { chooseRecipe, planEveryWeek } from "./choose-recipe";
import { goTo, monday, title } from "./open-list";
import { openChoices, option } from "./plan-screen";
import { showWholePage } from "./whole-page";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const value = (page: Page, name: string) => page.getByRole("group", { name, exact: true }).getByRole("status");
const press = (page: Page, name: string) => option(page, name).click();
/** The change shows before it is saved, so wait for the database too. */
const whenSaved = async (page: Page, change: () => Promise<unknown>) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_usual_plan") && response.request().method() === "POST");
  await change();
  expect((await saved).ok()).toBe(true);
};
const pressAndSave = (page: Page, name: string) => whenSaved(page, () => press(page, name));
const expectSummary = (page: Page, text: string) => expect(page.getByText(text, { exact: true })).toBeVisible();
const openPlan = async (page: Page) => {
  await openTab(page, "Hem");
  await goTo(page, "Planera veckan");
};
const openUsualOnAnotherPhone = async (browser: Browser, account: Account) => {
  const page = await browser.newPage();
  await signIn(page, account, "standardval");
  await expect(value(page, "Vuxna")).toBeVisible();
  return page;
};

test("BR-1-A standardvalen ställs in under Hushåll, gäller hela hushållet och är ifyllda på Planera, BR-8-C men inte hos andra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account, "");
  await openTab(page, "Hushåll");
  await goTo(page, "Standardval");
  await expect(title(page)).toHaveText("Standardval");
  for (const name of ["Fler: Vuxna", "Fler: Barn", "Färre: Middagar", "Fler: Matlådor", "Fisk 2", "Snabbt", "Så billigt som möjligt"]) await pressAndSave(page, name);
  await whenSaved(page, () => page.getByLabel("Barnets ålder").selectOption("4-9 år"));
  await expect(page.getByText("Inget uteslutet")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Barnets ålder")).toHaveValue("child_4_9");

  await openPlan(page);
  for (const week of ["Den här veckan", "Nästa vecka"]) {
    await press(page, week);
    await expect(page.getByRole("heading", { name: "Som ni brukar" })).toBeVisible();
    await expectSummary(page, "3 vuxna, 1 barn, 6 middagar och 1 matlåda. Gånger i veckan: fisk minst 2. Gärna snabbt. Så billigt som möjligt.");
  }

  await expect(value(await openUsualOnAnotherPhone(browser, await createAccountInHouseholdOf(account)), "Vuxna")).toHaveText("3");
  await expect(value(await openUsualOnAnotherPhone(browser, await createAccountWithHousehold()), "Vuxna")).toHaveText("2");
});

test("BR-1-A ändrade standardval ändrar inte en vecka som redan har recept, men nästa", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ris", ["2 dl ris"]);
  await signIn(page, account, "standardval");
  await pressAndSave(page, "Fler: Vuxna");
  await page.goto("planera");
  await expect(page.getByRole("heading", { name: "Veckans val" })).toBeVisible();
  await expectSummary(page, "2 vuxna och 7 middagar.");
  await press(page, "Nästa vecka");
  await expectSummary(page, "3 vuxna och 7 middagar.");
});

test("BR-1-A en ändring för veckan ändrar inte standardvalen", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await openChoices(page);
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_week_plan"));
  await press(page, "Fler: Vuxna");
  await saved;
  await openTab(page, "Hushåll");
  await goTo(page, "Standardval");
  await expect(value(page, "Vuxna")).toHaveText("2");
});

test("BR-1-A ett standardval som inte gick att spara tas tillbaka och appen säger det", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "standardval");
  await page.route("**/rpc/change_usual_plan", (route) => route.fulfill({ status: 400 }));
  await press(page, "Fler: Vuxna");
  await expect(page.getByRole("alert")).toHaveText("Valet sparades inte. Kontrollera nätet och försök igen.");
  await expect(value(page, "Vuxna")).toHaveText("2");
  await page.unroute("**/rpc/change_usual_plan");
  await pressAndSave(page, "Fler: Vuxna");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-1-A ett standardval som inte sparades innan man gick vidare sägs på Välj recept", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "standardval");
  await page.route("**/rpc/change_usual_plan", (route) => route.fulfill({ status: 400 }));
  await press(page, "Fler: Vuxna");
  await openPlan(page);
  await goTo(page, "Hitta recept");
  await expect(page.getByRole("alert")).toHaveText("Ditt senaste val sparades inte. Försök igen under Planera eller Standardval.");
});

const wishes = (page: Page) => page.getByRole("region", { name: "Gärna" });
const source = (page: Page) => page.getByRole("link", { name: "Näringsvärden från Livsmedelsverket" });

test("BR-4-E önskemål om näring sparas som standardval, är ifyllda på Planera, och visar gränsen och källan", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "standardval");
  await expect(value(page, "Vuxna")).toBeVisible();
  await pressAndSave(page, "Snabbt");
  await expect(source(page)).toHaveCount(0);
  for (const name of ["Kalorisnålt", "Fiberrikt"]) await pressAndSave(page, name);
  await expect(page.getByText("Högst 500 kcal per portion. Minst 1,5 g fiber per 100 kcal.")).toBeVisible();
  await expect(source(page)).toBeVisible();
  await wishes(page).scrollIntoViewIfNeeded();
  await expect(wishes(page)).toHaveScreenshot("nutrition-wishes.png");
  await expectToWorkOnPhones(page);

  await openPlan(page);
  await expectSummary(page, "2 vuxna och 7 middagar. Gärna snabbt, kalorisnålt, fiberrikt.");
  await expect(source(page)).toBeVisible();
  await expectToWorkOnPhones(page);
  await openChoices(page);
  await expect(wishes(page).getByRole("button", { name: "Kalorisnålt" })).toHaveAttribute("aria-pressed", "true");
  await expectToWorkOnPhones(page);
});

test("BR-13-A Standardval ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planEveryWeek(account, { children: ["child_1_3"], dinners: 5, lunchboxes: 4, fisk: 2, vego: 2, nöt: 1, atLeast: ["vego"], snabb: true, priceLevel: "cheapest" });
  await signIn(page, account, "standardval");
  await expect(value(page, "Middagar")).toHaveText("5");
  await expect(page.getByText("Inget uteslutet")).toBeVisible();
  await showWholePage(page);
  await expect(page).toHaveScreenshot("usual.png");
  await expectToWorkOnPhones(page);
});
