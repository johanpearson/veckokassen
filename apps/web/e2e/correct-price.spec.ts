import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { addStore } from "./add-store";
import { chooseRecipe, nextWeek } from "./choose-recipe";
import { goTo, newYearsDay, openList, openListOnAnotherPhone, title } from "./open-list";

const top = (page: Page) => page.getByRole("banner");
const row = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: name }).locator("label");
const dialog = (page: Page) => page.getByRole("dialog", { name: "Rätta ett pris" });
const openButton = (page: Page) => page.getByRole("button", { name: "Rätta ett pris" });
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test.beforeEach(({ page }) => page.clock.setFixedTime(newYearsDay));

/** Our own estimates are 2 × 60 + 15 + 28 = 163 kr. Everything is made up. */
async function householdAtLidl() {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["750 g smör", "1 l mjölk", "2 kg potatis", "salt"]);
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "potatis", size: [1, "kg"], price: 11 }]);
  return account;
}
const openLidl = async (page: Page) => {
  const account = await householdAtLidl();
  await openList(page, account, "Handla på Lidl Exempel");
  return account;
};
async function choose(page: Page, ware: string) {
  await openButton(page).click();
  await dialog(page).getByLabel("Vara").selectOption(ware);
}
async function correct(page: Page, kronor: string) {
  await choose(page, "Smör");
  await dialog(page).getByLabel("Vad kostade 500 g?").fill(kronor);
  await dialog(page).getByRole("button", { name: "Spara" }).click();
}

test("BR-6-C ett uppskattat pris rättas, räknas om efter antalet och märks som ert eget", async ({ page }) => {
  await openLidl(page);
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g ca 120 kr");
  await openButton(page).click();
  // What the store has a price for is not here, nor what has no known package.
  await expect(dialog(page).getByLabel("Vara").getByRole("option")).toHaveText(["Välj vara", "Mjölk", "Smör"]);
  await dialog(page).getByLabel("Vara").selectOption("Smör");
  await expect(dialog(page)).toContainText("500 g på Lidl Exempel. Uppskattat pris: ca 60 kr.");
  await dialog(page).getByLabel("Vad kostade 500 g?").fill("49,90");
  await expect(page).toHaveScreenshot("correct-price.png");
  await expectNoAxeErrors(page);
  await dialog(page).getByRole("button", { name: "Spara" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByText("Ert pris för smör på Lidl Exempel är sparat.")).toBeVisible();
  await expect(openButton(page)).toBeFocused();
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  await expect(top(page)).toContainText("137 kr 1 pris är uppskattat");
  await expect(page.getByRole("contentinfo")).toContainText("ca är vårt uppskattade pris. Ert pris är vad ni har betalat i butiken. Övriga priser är butikens.");
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page).toHaveScreenshot("corrected-list.png");
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  expect((await openButton(page).boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test("BR-6-C, BR-8-B det rättade priset gäller hela hushållet och nästa vecka, det senaste gäller, och det går att ta bort", async ({ page, browser }) => {
  const account = await householdAtLidl();
  await chooseRecipe(account, "Aaa två", ["500 g smör", "1 kg potatis"], { week: nextWeek });
  await openList(page, account, "Handla på Lidl Exempel");
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account), "Handla på Lidl Exempel");
  await correct(page, "50");
  await expect(row(family, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  await correct(family, "44,9");
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 90 kr");
  await goTo(family, "Recepten");
  await family.getByRole("button", { name: "Nästa vecka", exact: true }).click();
  await goTo(family, "Till inköpslistan");
  await expect(row(family, "smör")).toHaveText("smör 500 g Ert pris 45 kr");

  await choose(page, "Smör");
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
});

test("BR-6-A, BR-6-C utan hämtade priser väljer man butik, och då skiljer sig summorna åt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["500 g smör", "salt"]);
  await openList(page, account);
  // Without a store there is nothing to correct.
  await expect(openButton(page)).toHaveCount(0);
  // An open list is fetched again after each store, and would be shown first with only one of them.
  const list = page.url();
  await page.goto("about:blank");
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, []);
  await addStore(account, { chain: "coop", name: "Coop Exempel" }, []);
  await page.goto(list);
  await openButton(page).click();
  await dialog(page).getByLabel("Butik").selectOption("Lidl Exempel");
  await dialog(page).getByLabel("Vara").selectOption("Smör");
  await dialog(page).getByLabel("Vad kostade 500 g?").fill("40");
  await dialog(page).getByRole("button", { name: "Spara" }).click();
  await expect(title(page)).toHaveText("Handla på Lidl Exempel");
  await expect(top(page)).toContainText("40 kr inga priser är uppskattade");
  await expect(row(page, "smör")).toHaveText("smör 500 g Ert pris 40 kr");
});
