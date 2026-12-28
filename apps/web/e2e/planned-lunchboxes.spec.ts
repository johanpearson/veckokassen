import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { monday, title } from "./open-list";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const wares: Record<string, string> = { "Aaa lax": "drakfrukt", "Aaa gryta": "jackfrukt" };
/** 100 g for each portion, and four lunch boxes unless something else is said. */
async function createPlanned(lunchboxes = 4, dishes = Object.keys(wares)) {
  const account = await createAccountWithHousehold();
  await planWeek(account, { lunchboxes });
  for (const name of dishes) await chooseRecipe(account, name, [`200 g ${wares[name]}`]);
  return account;
}
const openHome = async (page: Page, account: Account) => {
  await signIn(page, account, "");
  await expect(title(page)).toHaveText("Aaa lax");
};
const card = (page: Page) => page.getByRole("region", { name: "Planerade matlådor" });
const summary = (page: Page) => card(page).locator("summary");
const button = (page: Page, name: `${"Fler" | "Färre"}: ${string}`) => card(page).getByRole("button", { name });
const inDish = (page: Page, name: string) => card(page).getByRole("group", { name, exact: true }).getByRole("status");
const saved = (page: Page) => page.waitForResponse((response) => response.url().includes("/rest/v1/week_recipes") && response.request().method() === "PATCH");
const pressAndSave = async (page: Page, name: Parameters<typeof button>[1]) => {
  const answer = saved(page);
  await button(page, name).click();
  expect((await answer).ok()).toBe(true);
};
/** On the list, with 200 g for the two adults and 100 g for each lunch box. */
const expectToBuy = async (page: Page, rows: string[]) => {
  await openTab(page, "Lista");
  await expect(page.getByRole("main").getByRole("listitem").locator("label")).toHaveText(rows, { ignoreCase: true });
};
/** The first answer is the slowest. */
async function slowDown(page: Page) {
  let requests = 0;
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    if (route.request().method() === "PATCH") {
      requests += 1;
      await new Promise((resolve) => setTimeout(resolve, 900 / requests));
    }
    await route.continue();
  });
}
const breakNetwork = (page: Page, method: "GET" | "PATCH") => page.route("**/rest/v1/week_recipes*", (route) => (route.request().method() === method ? route.fulfill({ status: 500 }) : route.continue()));
const openChoices = async (page: Page, account: Account) => {
  await openHome(page, account);
  await summary(page).click();
};
const failure = (page: Page) => card(page).getByRole("alert");

test("BR-3-B Hem visar veckans matlådor per rätt, och säger att de är planerade", async ({ page }) => {
  await openHome(page, await createPlanned());
  await expect(summary(page)).toHaveText("Planerade matlådor2 från Aaa lax och 2 från Aaa gryta");
  await expect(card(page).getByText("Så många har ni planerat. Appen vet inte hur många som är kvar.")).toBeVisible();
});

test("BR-3-A plus och minus ändrar antalet med samma gränser som i Planera, och listan och receptet följer med", async ({ page }) => {
  await openChoices(page, await createPlanned());
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(inDish(page, "Aaa lax")).toHaveText("3");
  await expect(inDish(page, "Aaa gryta")).toHaveText("1");
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(button(page, "Fler: Aaa lax")).toBeDisabled();
  await expect(button(page, "Färre: Aaa gryta")).toBeDisabled();
  await pressAndSave(page, "Färre: Aaa lax");
  await expect(summary(page)).toHaveText("Planerade matlådor3 från Aaa lax och 1 från Aaa gryta");
  await page.getByRole("banner").getByRole("link", { name: "Visa receptet" }).click();
  await expect(page.getByText("för 2 vuxna och 3 matlådor: 5 portioner")).toBeVisible();
  await expectToBuy(page, ["Drakfrukt 500 g", "Jackfrukt 300 g"]);
});

test("BR-3-B lådor som ingen rätt har syns, med hur man ger dem en", async ({ page }) => {
  await openHome(page, await createPlanned(4, ["Aaa lax"]));
  await expect(card(page).getByText("saknar rätt")).toHaveCount(0);
  await summary(page).click();
  await pressAndSave(page, "Färre: Aaa lax");
  await expect(card(page).getByText("1 matlåda saknar rätt. Öppna Planerade matlådor och välj en.")).toBeVisible();
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(card(page).getByText("saknar rätt")).toHaveCount(0);
});

test("BR-3-A utan matlådor finns inget kort, och de som väljs i Planera syns på Hem", async ({ page }) => {
  const account = await createPlanned(0);
  await openHome(page, account);
  await expect(page.getByRole("region", { name: "Resten av veckan" })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await planWeek(account, { lunchboxes: 1 });
  await page.reload();
  await expect(summary(page)).toHaveText("Planerade matlådor1 från Aaa lax");
});

test("BR-3-A snabba tryck räknas alla, även när svaren dröjer, och BR-8 den andra i hushållet ser det", async ({ page, browser }) => {
  const account = await createPlanned(6);
  const family = await browser.newPage();
  await family.clock.setFixedTime(monday);
  await openHome(family, await createAccountInHouseholdOf(account));
  await openChoices(page, account);
  await slowDown(page);
  // Every number that is shown, since an old answer must not show for a moment.
  await inDish(page, "Aaa lax").evaluate((output) => {
    const shown: string[] = [];
    new MutationObserver(() => shown.push(output.textContent)).observe(output, { characterData: true, childList: true, subtree: true });
    Object.assign(window, { shown });
  });
  for (const lunchboxes of ["4", "5", "6"]) {
    await button(page, "Fler: Aaa lax").click();
    await expect(inDish(page, "Aaa lax")).toHaveText(lunchboxes);
  }
  await expect(summary(family)).toHaveText("Planerade matlådor6 från Aaa lax");
  await page.unrouteAll({ behavior: "wait" });
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => (window as unknown as { shown: string[] }).shown)).toEqual(["4", "5", "6"]);
  await page.reload();
  await expect(summary(page)).toHaveText("Planerade matlådor6 från Aaa lax");
});

test("BR-3-A ett antal som inte sparades tas tillbaka och kortet säger det, tills nästa tryck", async ({ page }) => {
  await openChoices(page, await createPlanned());
  await breakNetwork(page, "PATCH");
  await button(page, "Fler: Aaa lax").click();
  await expect(failure(page)).toHaveText("Veckan ändrades inte. Kontrollera nätet och försök igen.");
  await expect(inDish(page, "Aaa lax")).toHaveText("2");
  await page.unroute("**/rest/v1/week_recipes*");
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(failure(page)).toHaveCount(0);
  await expect(inDish(page, "Aaa lax")).toHaveText("3");
});

test("BR-3-A när bara svaret försvann står det sparade antalet kvar, utan fel", async ({ page }) => {
  await openChoices(page, await createPlanned());
  await page.route("**/rest/v1/week_recipes*", async (route) => {
    if (route.request().method() !== "PATCH") return route.continue();
    await route.fetch();
    return route.abort();
  });
  await button(page, "Fler: Aaa lax").click();
  await expect(failure(page)).toHaveCount(0);
  await expect(inDish(page, "Aaa lax")).toHaveText("3");
  await page.reload();
  await expect(summary(page)).toHaveText("Planerade matlådor3 från Aaa lax och 1 från Aaa gryta");
});

test("BR-3-A ett sparat antal står kvar när listan sedan inte går att hämta", async ({ page }) => {
  await openChoices(page, await createPlanned());
  await breakNetwork(page, "GET");
  await pressAndSave(page, "Fler: Aaa lax");
  await expect(page.getByRole("alert").filter({ hasText: "Vi når inte servern." })).toBeVisible({ timeout: 12_000 });
  await expect(inDish(page, "Aaa lax")).toHaveText("3");
});

test("BR-13-A kortet ligger under karusellen, ser ut som senast godkända skärmbild, och håller i 390, 375 och 360 px utan axe-fel", async ({ page }) => {
  await openChoices(page, await createPlanned(5));
  const carousel = (await page.getByRole("region", { name: "Resten av veckan" }).boundingBox())!;
  expect((await card(page).boundingBox())!.y).toBeGreaterThanOrEqual(carousel.y + carousel.height);
  await pressAndSave(page, "Färre: Aaa lax");
  await pressAndSave(page, "Färre: Aaa gryta");
  await expect(card(page).getByText("saknar rätt")).toBeVisible();
  for (const width of [390, 375, 360]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(card(page)).toHaveScreenshot("planned-lunchboxes.png");
});
