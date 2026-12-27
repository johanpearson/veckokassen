import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { addStore } from "./add-store";
import { call, chooseRecipe, nextWeek, planWeek } from "./choose-recipe";
import { goToRecipes, openMenu, openSum } from "./list-sheets";
import { goTo, monday, openList, openListOnAnotherPhone, title } from "./open-list";
import { expectToWorkOnPhones } from "./works-on-phones";

const top = (page: Page) => page.getByRole("banner");
const row = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: name }).locator("label");
const dialog = (page: Page) => page.getByRole("dialog", { name: "Rätta priset på smör" });
const more = (page: Page) => page.getByRole("button", { name: /^Mer om smör/ });
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

/** Opens it and writes 49,90. */
async function expectSheet(page: Page, { about, screenshot }: { readonly about: string; readonly screenshot: string }) {
  await openButter(page);
  await expect(dialog(page)).toContainText(about);
  await dialog(page).getByLabel("Vad kostade 500 g?").fill("49,90");
  await expect(page).toHaveScreenshot(screenshot);
}
async function removePrice(page: Page, message: string) {
  await openButter(page);
  await dialog(page).getByRole("button", { name: "Ta bort ert pris" }).click();
  await expect(page.getByText(message)).toBeVisible();
}
const expectButter = (page: Page, text: string) => expect(row(page, "smör")).toHaveText(`smör ${text}`);

/** Our own estimates are 2 × 60 + 15 + 28 = 163 kr. Everything is made up. */
async function householdAtLidl() {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["750 g smör", "1 l mjölk", "2 kg potatis", "salt"]);
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "potatis", size: [1, "kg"], price: 11 }]);
  return account;
}
const openLidl = async (page: Page) => {
  const account = await householdAtLidl();
  await openList(page, account, "Lidl Exempel");
  return account;
};
const openButter = async (page: Page) => (await openMenu(page, "smör")).getByRole("button", { name: /^Rätta priset/ }).click();
async function correct(page: Page, kronor: string) {
  await openButter(page);
  await dialog(page).getByLabel("Vad kostade 500 g?").fill(kronor);
  await dialog(page).getByRole("button", { name: "Spara" }).click();
}

test("BR-6-C ett uppskattat pris rättas, räknas om efter antalet och märks som ert eget", async ({ page }) => {
  await openLidl(page);
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g ca 120 kr");
  await expectSheet(page, { about: "500 g på Lidl Exempel. Uppskattat pris: ca 60 kr.", screenshot: "correct-price.png" });
  await expectNoAxeErrors(page);
  await dialog(page).getByRole("button", { name: "Spara" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByText("Ert pris för smör på Lidl Exempel är sparat.")).toBeVisible();
  await expect(more(page)).toBeFocused();
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  await expect(top(page)).toContainText("137 kr");
  const sums = await openSum(page);
  for (const text of ["1 pris är uppskattat.", "Ert pris är vad ni har betalat. Övriga priser är butikens."]) await expect(sums).toContainText(text);
  await page.keyboard.press("Escape");
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page).toHaveScreenshot("corrected-list.png");
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  expect((await more(page).boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test("BR-6-C, BR-8-B det rättade priset gäller hela hushållet och nästa vecka, det senaste gäller, och det går att ta bort", async ({ page, browser }) => {
  const account = await householdAtLidl();
  await chooseRecipe(account, "Aaa två", ["500 g smör", "1 kg potatis"], { week: nextWeek });
  await openList(page, account, "Lidl Exempel");
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account), "Lidl Exempel");
  await correct(page, "50");
  await expect(row(family, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  await correct(family, "44,9");
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 90 kr");
  await goToRecipes(family);
  await family.getByRole("button", { name: "Nästa vecka", exact: true }).click();
  await goTo(family, "Till inköpslistan");
  await expect(row(family, "smör")).toHaveText("smör 500 g Ert pris 45 kr");

  await openButter(page);
  await expect(dialog(page)).toContainText("500 g på Lidl Exempel. Ert pris: 44,90 kr. Uppskattat pris: ca 60 kr.");
  await expect(dialog(page).getByLabel("Vad kostade 500 g?")).toHaveValue("44,90");
  await expectNoAxeErrors(page);
  await dialog(page).getByRole("button", { name: "Ta bort ert pris" }).click();
  await expect(page.getByText("Ert pris för smör på Lidl Exempel är borttaget.")).toBeVisible();
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g ca 120 kr");
  await expect(row(family, "smör")).toHaveText("smör 500 g ca 60 kr");
});

test("BR-6-C ett orimligt belopp stoppas med en förklaring", async ({ page }) => {
  await openLidl(page);
  for (const kronor of ["0", "-5", "1001"]) {
    await correct(page, kronor);
    await expect(dialog(page).getByRole("alert")).toHaveText("Skriv ett belopp över 0 och högst 1 000 kr, till exempel 24,90.");
    await expect(dialog(page).getByLabel("Vad kostade 500 g?")).toBeFocused();
    await dialog(page).getByRole("button", { name: "Avbryt" }).click();
  }
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g ca 120 kr");
});

test("BR-6-C utan nät säger appen att priset inte sparades, och de rättade priserna går att läsa", async ({ page, context }) => {
  await openLidl(page);
  await correct(page, "50");
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await context.setOffline(true);
  await page.reload();
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  await correct(page, "40");
  await expect(dialog(page).getByRole("alert")).toHaveText("Priset sparades inte. Kontrollera nätet och försök igen.");
  await expect(dialog(page).getByLabel("Vad kostade 500 g?")).toHaveValue("40");
  await context.setOffline(false);
  await dialog(page).getByRole("button", { name: "Spara" }).click();
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 80 kr");
});

test("BR-6-C när servern säger nej säger appen att priset inte sparades", async ({ page }) => {
  await openLidl(page);
  await page.route("**/rest/v1/corrected_prices*", (route) => route.fulfill({ status: 500, json: {} }));
  await correct(page, "50");
  await expect(dialog(page).getByRole("alert")).toHaveText("Priset sparades inte. Kontrollera nätet och försök igen.");
});

test("BR-6-C på ett nät där hämtningen av listan hänger sparas priset ändå genast, och finns kvar när listan kommer", async ({ page }) => {
  await openLidl(page);
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g ca 120 kr");
  const prices = "**/rest/v1/rpc/prices_for_list*";
  let answer = () => {};
  const isTimeToAnswer = new Promise<void>((resolve) => (answer = resolve));
  await page.route(prices, async (route) => {
    // From before the price was saved.
    const response = await route.fetch();
    await isTimeToAnswer;
    await route.fulfill({ response });
  });
  const hanging = page.waitForRequest(prices);
  // The app fetches the list again when the network is back.
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await hanging;
  await correct(page, "50");
  await expect(dialog(page)).toHaveCount(0, { timeout: 3000 });
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  const fetched = page.waitForResponse(prices);
  answer();
  await fetched;
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  // The app can have asked once more, and the question must not outlive the test.
  await page.unrouteAll({ behavior: "wait" });
});

/** Without a store. Our own estimates are 2 × 60 + 15 = 135 kr. */
async function householdWithoutStore() {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["750 g smör", "1 l mjölk"]);
  await chooseRecipe(account, "Aaa två", ["500 g smör"], { week: nextWeek });
  return account;
}

test("BR-6-C, BR-21-B utan butiker rättas priset för hela hushållet, och räknas med i listans summa och i budgeten", async ({ page, browser }) => {
  const account = await householdWithoutStore();
  await planWeek(account, { priceLevel: "budget", budget: 100 });
  await openList(page, account);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await correct(page, "49,90");
  await expect(page.getByText("Ert pris för smör är sparat.")).toBeVisible();
  for (const phone of [page, family]) await expectButter(phone, "2 × 500 g Ert pris 100 kr");
  await expect(top(family)).toContainText("115 kr");
  await expect(title(page)).toHaveText("Inköpslista");
  await expect(await openSum(page)).toContainText("Ert pris är vad ni har betalat.");
  await goToRecipes(family);
  await expect(family.getByText("Med hela förpackningar landar veckan på ca 115 kr. Budgeten är 100 kr.")).toBeVisible();
  await family.getByRole("button", { name: "Nästa vecka", exact: true }).click();
  await goTo(family, "Till inköpslistan");
  await expectButter(family, "500 g Ert pris 50 kr");
});

test("BR-6-C utan butiker går priset att läsa utan nät, och att ta bort", async ({ page, context }) => {
  await openList(page, await householdWithoutStore());
  await correct(page, "50");
  await expectButter(page, "2 × 500 g Ert pris 100 kr");
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await context.setOffline(true);
  await page.reload();
  await expectButter(page, "2 × 500 g Ert pris 100 kr");
  await expect(top(page)).toContainText("115 kr");
  await context.setOffline(false);
  await removePrice(page, "Ert pris för smör är borttaget.");
  await expectButter(page, "2 × 500 g ca 120 kr");
});

for (const refused of ["rpc/prices_for_list", "corrected_prices"]) {
  test(`BR-6-C utan butiker är priset kvar när servern säger nej till ${refused}`, async ({ page }) => {
    await openList(page, await householdWithoutStore());
    await correct(page, "50");
    await expectButter(page, "2 × 500 g Ert pris 100 kr");
    const asked = `**/rest/v1/${refused}*`;
    await page.route(asked, (route) => route.fulfill({ status: 500, json: {} }));
    const answer = page.waitForResponse(asked);
    await page.reload();
    await answer;
    // The list is saved again when all of it has arrived.
    await page.waitForLoadState("networkidle");
    await expectButter(page, "2 × 500 g Ert pris 100 kr");
  });
}

test("BR-6-C, BR-13-A arket utan butik ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  await openList(page, await householdWithoutStore());
  await expectSheet(page, { about: "500 g. Uppskattat pris: ca 60 kr.", screenshot: "correct-price-without-store.png" });
  await expectToWorkOnPhones(page);
});

test("BR-6-C får hushållet butiker gäller priset i alla, tills det rättas i en av dem", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["500 g smör", "1 l mjölk", "1 kg potatis"]);
  for (const paid of [{ ware: "smör", kronor: 40 }, { ware: "potatis", kronor: 99 }]) await call(account, "corrected_prices", paid);
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "potatis", size: [1, "kg"], price: 11 }]);
  await addStore(account, { chain: "coop", name: "Coop Exempel" }, []);
  await openList(page, account, "Lidl Exempel");
  await expect(row(page, "potatis")).toHaveText("potatis 1 kg 11 kr");
  await expectButter(page, "500 g Ert pris 40 kr");
  await correct(page, "50");
  await expectButter(page, "500 g Ert pris 50 kr");
  // 40 + 15 + 99 in the other store.
  await expect((await openSum(page)).getByRole("button", { name: /^Coop Exempel/ })).toContainText("154 kr");
  await page.keyboard.press("Escape");
  // First the store's own, and then the one that holds in all stores.
  await removePrice(page, "Ert pris för smör på Lidl Exempel är borttaget.");
  await expectButter(page, "500 g Ert pris 40 kr");
  await openButter(page);
  await expect(dialog(page)).toContainText("500 g på Lidl Exempel. Ert pris: 40 kr i alla butiker. Uppskattat pris: ca 60 kr.");
  await dialog(page).getByRole("button", { name: "Avbryt" }).click();
  await removePrice(page, "Ert pris för smör är borttaget.");
  await expectButter(page, "500 g ca 60 kr");
});

test("BR-6-A, BR-6-C utan hämtade priser väljer man butik, och då skiljer sig summorna åt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["500 g smör", "salt"]);
  await openList(page, account);
  // An open list is fetched again after each store, and would be shown first with only one of them.
  const list = page.url();
  await page.goto("about:blank");
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, []);
  await addStore(account, { chain: "coop", name: "Coop Exempel" }, []);
  await page.goto(list);
  await openButter(page);
  await dialog(page).getByLabel("Butik").selectOption("Lidl Exempel");
  await dialog(page).getByLabel("Vad kostade 500 g?").fill("40");
  await dialog(page).getByRole("button", { name: "Spara" }).click();
  await expect(title(page)).toHaveText("Lidl Exempel");
  await expect(top(page)).toContainText("40 kr");
  await expect(await openSum(page)).toContainText("Visas nu. Inga priser är uppskattade 40 kr");
  await expect(row(page, "smör")).toHaveText("smör 500 g Ert pris 40 kr");
});
