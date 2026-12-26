import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { chooseRecipe } from "./choose-recipe";
import { goToRecipes } from "./list-sheets";
import { goTo, monday, title } from "./open-list";
import { showWholePage } from "./whole-page";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const value = (page: Page, name: string) => page.getByRole("group", { name, exact: true }).getByRole("status");
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
/** The change shows before it is saved, so wait for the database too. */
const whenSaved = async (page: Page, change: () => Promise<unknown>) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_week_plan") && response.request().method() === "POST");
  await change();
  expect((await saved).ok()).toBe(true);
};
const pressAndSave = (page: Page, name: string) => whenSaved(page, () => press(page, name));
const chooseAge = (page: Page, label: string, age: string) => whenSaved(page, () => page.getByLabel(label, { exact: true }).selectOption(age));
const openPlan = async (page: Page, account: Account) => {
  await signIn(page, account);
  await expect(value(page, "Vuxna")).toBeVisible();
};
const openPlanOnAnotherPhone = async (browser: Browser, account: Account) => {
  const page = await browser.newPage();
  await page.clock.setFixedTime(monday);
  await openPlan(page, account);
  return page;
};
const expectChoices = async (page: Page, [adults, children, dinners]: [string, string, string]) => {
  await expect(value(page, "Vuxna")).toHaveText(adults);
  await expect(value(page, "Barn")).toHaveText(children);
  await expect(value(page, "Middagar")).toHaveText(dinners);
};
const items = (page: Page) => page.getByRole("main").getByRole("listitem");
/** On the shopping list, without the buttons. */
const itemsToBuy = (page: Page) => items(page).locator("label");

test("BR-1-A valen finns kvar efter omladdning, BR-8 syns för den andra i hushållet, BR-8-C men inte för andra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await openPlan(page, account);
  await expectChoices(page, ["2", "0", "7"]);
  await expect(title(page)).toHaveText("Vecka 53, sju middagar");
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await pressAndSave(page, "Fler: Vuxna");
  await pressAndSave(page, "Fler: Barn");
  await expect(page.getByLabel("Barnets ålder")).toHaveValue("child_1_3");
  await pressAndSave(page, "Fler: Barn");
  await chooseAge(page, "Ålder, barn 2", "10-17 år");
  await pressAndSave(page, "Färre: Middagar");
  await expect(title(page)).toHaveText("Vecka 53, sex middagar");

  for (const phone of [page, await openPlanOnAnotherPhone(browser, await createAccountInHouseholdOf(account))]) {
    await phone.reload();
    await expectChoices(phone, ["3", "2", "6"]);
    await expect(phone.getByLabel("Ålder, barn 1")).toHaveValue("child_1_3");
    await expect(phone.getByLabel("Ålder, barn 2")).toHaveValue("child_10_17");
  }
  await expectChoices(await openPlanOnAnotherPhone(browser, await createAccountWithHousehold()), ["2", "0", "7"]);
});

test("BR-1-A valen är ifyllda nästa vecka, och en ändring då ändrar inte veckan före", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  await pressAndSave(page, "Fler: Barn");
  await pressAndSave(page, "Färre: Middagar");
  await expect(page.getByText("Förra veckans val är ifyllda.")).toHaveCount(0);
  await press(page, "Nästa vecka");
  await expect(title(page)).toHaveText("Vecka 1, sex middagar");
  await expect(page.getByText("Förra veckans val är ifyllda.")).toBeVisible();
  await expectChoices(page, ["2", "1", "6"]);
  await pressAndSave(page, "Fler: Vuxna");
  await press(page, "Den här veckan");
  await expectChoices(page, ["2", "1", "6"]);
  await press(page, "Nästa vecka");
  await expectChoices(page, ["3", "1", "6"]);

  // The chosen week is the one that opens, and it is still there on the way back.
  await goTo(page, "Hitta recept");
  await expect(title(page)).toHaveText("Vad blir det vecka 1?");
  await goTo(page, "Planera");
  await expect(title(page)).toHaveText("Vecka 1, sex middagar");

  // Two weeks later, week 1 has passed.
  await page.clock.setFixedTime(new Date(2021, 0, 11, 8));
  await page.reload();
  await expect(title(page)).toHaveText("Vecka 2, sex middagar");
  await expectChoices(page, ["3", "1", "6"]);
});

test("BR-1-A Planera som har legat öppen över söndagen ändrar inte den gamla veckan", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  await page.clock.setFixedTime(new Date(2021, 0, 4, 8));
  await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  await expect(title(page)).toHaveText("Vecka 1, sju middagar");
});

test("BR-1-A två mobiler som ändrar olika val skriver inte över varandra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await openPlan(page, account);
  const family = await openPlanOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await pressAndSave(family, "Fler: Barn");
  await pressAndSave(page, "Färre: Middagar");
  await expectChoices(page, ["2", "1", "6"]);
});

test("BR-1-A snabba tryck räknas alla, även när svaren dröjer", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  let requests = 0;
  await page.route("**/rpc/change_week_plan", async (route) => {
    // The first one is the slowest.
    requests += 1;
    await new Promise((resolve) => setTimeout(resolve, 900 / requests));
    await route.continue();
  });
  for (let presses = 1; presses <= 3; presses += 1) await press(page, "Fler: Vuxna");
  await expect(value(page, "Vuxna")).toHaveText("5");
  await goTo(page, "Hitta recept");
  await expect(page.getByText("7 av 7 valda")).toBeVisible();
  await goTo(page, "Planera");
  await expect(value(page, "Vuxna")).toHaveText("5");
  expect(requests).toBe(3);
});

test("BR-1-A det går inte att välja färre än 1 eller fler än 7 middagar", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  await expect(page.getByRole("button", { name: "Fler: Middagar" })).toBeDisabled();
  await page.getByRole("button", { name: "Fler: Middagar" }).dispatchEvent("click");
  await expect(value(page, "Middagar")).toHaveText("7");
  for (let dinners = 6; dinners >= 1; dinners -= 1) await pressAndSave(page, "Färre: Middagar");
  await expect(title(page)).toHaveText("Vecka 53, en middag");
  await expect(page.getByRole("button", { name: "Färre: Middagar" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Färre: Middagar" })).toBeFocused();
});

test("BR-1-A ett val som inte gick att spara tas tillbaka och appen säger det", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  await pressAndSave(page, "Fler: Vuxna");
  await page.route("**/rpc/change_week_plan", (route) => route.fulfill({ status: 400 }));
  await press(page, "Fler: Vuxna");
  await expect(page.getByRole("alert")).toHaveText("Valet sparades inte. Kontrollera nätet och försök igen.");
  await expect(value(page, "Vuxna")).toHaveText("3");
  await page.unroute("**/rpc/change_week_plan");
  await pressAndSave(page, "Fler: Vuxna");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-1-A Planera visar den vecka som man senast såg i Välj recept", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  await goTo(page, "Hitta recept");
  await press(page, "Nästa vecka");
  await expect(title(page)).toHaveText("Vad blir det vecka 1?");
  await goTo(page, "Planera");
  await expect(title(page)).toHaveText("Vecka 1, sju middagar");
  await page.reload();
  await expect(title(page)).toHaveText("Vecka 1, sju middagar");
});

test("BR-1-A ett val som inte sparades innan man gick vidare sägs på nästa skärm", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  await page.route("**/rpc/change_week_plan", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ status: 400 });
  });
  await press(page, "Fler: Vuxna");
  await goTo(page, "Hitta recept");
  await expect(page.getByRole("alert")).toHaveText("Ditt senaste val under Planera sparades inte. Gå dit och försök igen.");
  await expect(page.getByRole("button", { name: "Föreslå en ny vecka" })).toBeEnabled();
  await expect(page.getByText("0 av 7 valda")).toBeVisible();
  await goTo(page, "Planera");
  await expect(page.getByRole("alert")).toHaveText("Valet sparades inte. Kontrollera nätet och försök igen.");
  await expect(value(page, "Vuxna")).toHaveText("2");
});

test("BR-1-A ett val som sparades fast svaret försvann syns som sparat", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  await page.route("**/rpc/change_week_plan", async (route) => {
    await route.fetch();
    await route.fulfill({ status: 400 });
  });
  const loadedAgain = page.waitForResponse((response) => response.url().includes("/rest/v1/week_plans"));
  await press(page, "Fler: Barn");
  await loadedAgain;
  await page.waitForLoadState("networkidle");
  await expect(value(page, "Barn")).toHaveText("1");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-1-A Planera hämtar valen igen när appen tas fram", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await openPlan(page, account);
  const family = await openPlanOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await pressAndSave(family, "Fler: Barn");
  await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  await expect(value(page, "Barn")).toHaveText("1");
});

test("BR-1-A när valen inte går att nå säger appen det i stället för att gissa", async ({ page }) => {
  await page.route("**/rest/v1/week_plans*", (route) => route.fulfill({ status: 500 }));
  await signIn(page, await createAccountWithHousehold());
  await expect(page.getByRole("alert")).toHaveText("Vi når inte valen. Kontrollera nätet och försök igen.", { timeout: 12_000 });
  await expect(value(page, "Vuxna")).toHaveCount(0);
  await goTo(page, "Hitta recept");
  await expect(page.getByRole("alert")).toHaveText("Vi når inte veckan. Kontrollera nätet och försök igen.", { timeout: 12_000 });
  await expect(page.getByRole("button", { name: /^Välj / }).first()).toBeDisabled();
});

test("BR-1-A mängderna i listan och på receptsidan räknas om efter vilka som äter", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g drakfrukt", "1 st gul lök", "salt"], { servings: 4 });
  await chooseRecipe(account, "Aaa två", ["300 g drakfrukt"], { servings: 2 });
  await openPlan(page, account);
  await pressAndSave(page, "Fler: Barn");
  // 2 + 0.4 portions: 600 / 4 * 2.4 + 300 / 2 * 2.4 = 360 + 360.
  await goTo(page, "Hitta recept");
  await goTo(page, "Till inköpslistan");
  await expect(itemsToBuy(page)).toHaveText([/^gul lök 1 kg/i, "Salt Receptet anger ingen mängd.", "Drakfrukt 720 g"], { ignoreCase: true });
  await goToRecipes(page);
  await page.getByRole("main").getByRole("link", { name: "Aaa ett" }).click();
  await expect(page.getByText("Vecka 53, för 2 vuxna och 1 barn: 2,4 portioner")).toBeVisible();
  await expect(items(page)).toHaveText(["360 gdrakfrukt", "0,6 stgul lök", "salt"]);
  // The recipe itself is not changed.
  await goTo(page, "Ändra receptet");
  await expect(page.getByRole("button", { name: "Ändra: 600 g drakfrukt" })).toBeVisible();
  await goTo(page, "Avbryt");

  await goTo(page, "Tillbaka till veckans recept");
  await goTo(page, "Planera");
  await chooseAge(page, "Barnets ålder", "4-9 år");
  await goTo(page, "Hitta recept");
  await goTo(page, "Till inköpslistan");
  // 2.7 portions: 405 + 405.
  await expect(itemsToBuy(page)).toHaveText([/^gul lök 1 kg/i, "Salt Receptet anger ingen mängd.", "Drakfrukt 810 g"], { ignoreCase: true });
});

test("BR-1-A utan veckans val visar receptet sina egna mängder och säger det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g drakfrukt"], { servings: 4 });
  await signIn(page, account);
  await page.route("**/rest/v1/week_plans*", (route) => route.fulfill({ status: 400 }));
  await openTab(page, "Recept");
  await goTo(page, "Aaa ett");
  await expect(page.getByText("För receptets 4 portioner, 1 vara utan pris.")).toBeVisible();
  await expect(items(page)).toHaveText(["600 gdrakfrukt"]);
});

test("BR-1-A antalet middagar styr hur många recept veckan rymmer, och veckans rad visar alla dagar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const name of ["Aaa 1", "Aaa 2", "Aaa 3"]) await chooseRecipe(account, name, ["salt"]);
  await openPlan(page, account);
  for (let dinners = 6; dinners >= 3; dinners -= 1) await pressAndSave(page, "Färre: Middagar");
  await goTo(page, "Hitta recept");
  const count = page.getByRole("contentinfo").getByRole("status");
  const days = page.getByRole("list", { name: "Valda recept" }).getByRole("listitem");
  await expect(count).toHaveText("3 av 3 valda");
  await expect(days).toHaveText([/^Mån Aaa/, /^Tis Aaa/, /^Ons Aaa/, "Tor Inget valt", "Fre Inget valt", "Lör Inget valt", "Sön Inget valt"]);
  await page.getByRole("button", { name: /^Välj / }).first().click();
  await expect(page.getByRole("alert")).toHaveText("Veckan är full. Ta bort ett recept först.");

  // Every chosen recipe is still shown, since the shopping list has them all.
  await goTo(page, "Planera");
  await pressAndSave(page, "Färre: Middagar");
  await goTo(page, "Hitta recept");
  await expect(count).toHaveText("3 av 2 valda");
  await expect(days.filter({ hasText: "Aaa" })).toHaveCount(3);
});

test("BR-13-A Planera med barn ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  await openPlan(page, await createAccountWithHousehold());
  for (const name of ["Fler: Barn", "Fler: Barn", "Snabbt", "Bra matlåda"]) await pressAndSave(page, name);
  await press(page, "Nästa vecka");
  await expect(page.getByText("Förra veckans val är ifyllda.")).toBeVisible();
  await expect(page.getByText("Inget uteslutet")).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await showWholePage(page);
  await expect(page).toHaveScreenshot("week-plan.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button:visible, a, select").all()) {
    const box = await target.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  }
});
