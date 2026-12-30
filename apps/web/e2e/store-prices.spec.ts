import { expect, type Page, test } from "@playwright/test";
import { type Account, callFunction, callSupabase, chooseStartTab, createAccount, createAccountWithHousehold, leaveGuide, letRunApp, newEmail, openTab, signIn } from "./accounts";
import { addStore } from "./add-store";
import { call, chooseRecipe, nextWeek } from "./choose-recipe";
import { openMenu, openSum, openWeeks, sheet } from "./list-sheets";
import { listening } from "./listening";
import { goTo, monday, openList, title } from "./open-list";
import { showWholePage } from "./whole-page";
import { expectToWorkOnPhones } from "./works-on-phones";

const row = (page: Page, ware: string) => page.getByRole("main").getByRole("listitem").filter({ hasText: ware }).locator("label");
const pricesFor = (page: Page, household: string) => page.getByRole("switch", { name: `Butikernas priser för ${household}` });
const expectOn = (page: Page, household: string, on: boolean) => expect(pricesFor(page, household)).toHaveAttribute("aria-checked", String(on));
const estimated = (page: Page) => page.getByText("Priserna är uppskattade", { exact: true });
const attribution = (page: Page) => page.getByRole("link", { name: "Prisdata från primat.nu" });
const createRunner = async () => {
  const account = await createAccountWithHousehold();
  letRunApp(account);
  return account;
};
/** With a name of its own, since the database is shared by all tests. */
async function createInvited(runner: Account, name = `Familjen ${newEmail().slice(0, 8)}`) {
  const account = await createAccount();
  const { code } = await callFunction("create_household_invite", runner);
  expect(await callFunction("create_household", account, { code, name })).toBe("created");
  await chooseStartTab(account, "home");
  await leaveGuide(account, null);
  return { account, name };
}
const householdOf = async ({ token }: Account): Promise<string> => (await (await callSupabase("/rest/v1/households?select=id", {}, token)).json())[0].id;
const setStorePrices = async (runner: Account, account: Account, is_on: boolean) => expect(await callFunction("set_store_prices", runner, { household: await householdOf(account), is_on })).toBe(true);
const openWeek = async (page: Page, name: string) => (await openWeeks(page)).getByRole("link", { name }).click();
const showAgain = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

/** The switch shows the choice at once. Then it is saved, and the list is fetched again. */
async function changePrices(page: Page, household: string) {
  const answers = ["/rpc/households_in_app", "/household_invites"].map((path) => page.waitForResponse((response) => new URL(response.url()).pathname.endsWith(path) && response.request().method() !== "OPTIONS"));
  await pricesFor(page, household).click();
  await Promise.all(answers);
}

/** As on a slow network, so that the second press comes while the first is being saved. */
async function pressTwice(page: Page, runner: Account) {
  const { name } = await createInvited(runner);
  await signIn(page, runner, "profil/hushall");
  await expectOn(page, name, false);
  await page.route("**/rpc/households_in_app", async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  await pricesFor(page, name).click();
  await expectOn(page, name, true);
  await pricesFor(page, name).click();
  return name;
}

test("BR-21-B ett tryck medan det förra valet sparas gäller också", async ({ page }) => {
  const runner = await createRunner();
  let fetches = 0;
  page.on("response", (response) => (fetches += response.url().endsWith("households_in_app") ? 1 : 0));
  const name = await pressTwice(page, runner);
  await expectOn(page, name, false);
  // When the screen opened, and after each of the two was saved.
  await expect.poll(() => fetches, { timeout: 10_000 }).toBe(3);
  await expectOn(page, name, false);
  await page.reload();
  await expectOn(page, name, false);
});

test("BR-21-B går det andra valet inte att spara visas det första, som sparades", async ({ page }) => {
  const runner = await createRunner();
  let saves = 0;
  await page.route("**/rpc/set_store_prices", (route) => (++saves === 1 ? route.continue() : route.fulfill({ status: 400, json: {}, headers: { "access-control-allow-origin": "*" } })));
  const name = await pressTwice(page, runner);
  await expect(page.getByRole("alert")).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
  await expectOn(page, name, true);
});

test("BR-21-B nya hushåll har butikernas priser avstängda, och den som driver appen slår på och av dem", async ({ page, browser }) => {
  const runner = await createRunner();
  const { account, name } = await createInvited(runner);
  const phone = await browser.newPage();
  await signIn(phone, account, "familj");
  await expect(estimated(phone)).toBeVisible();
  await expect(phone.getByRole("link", { name: "Våra butiker" })).toHaveCount(0);

  await signIn(page, runner, "profil/hushall");
  const household = page.getByRole("list", { name: "Hushåll", exact: true }).getByRole("listitem").filter({ hasText: name });
  await expect(household).toHaveText(`${name}1 personBara uppskattade priser`);
  await expectOn(page, name, false);
  await changePrices(page, name);
  await expect(household).toHaveText(`${name}1 personButikernas priser`);
  await expectOn(page, name, true);
  await showAgain(phone);
  await expect(phone.getByRole("link", { name: "Våra butiker" })).toBeVisible();
  await expect(phone.getByRole("link", { name: "Köper ofta" })).toBeVisible();
  await expect(estimated(phone)).toHaveCount(0);

  await changePrices(page, name);
  await expect(household).toContainText("Bara uppskattade priser");
  await showAgain(phone);
  await expect(estimated(phone)).toBeVisible();

  await page.context().setOffline(true);
  await pricesFor(page, name).click();
  await expect(page.getByRole("alert")).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
  await expectOn(page, name, false);
});

test("BR-21-B slås det av försvinner butikens priser direkt ur en öppen lista, men hushållets egna är kvar", async ({ page }) => {
  await page.clock.setFixedTime(monday);
  const runner = await createRunner();
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["750 g smör", "2 kg potatis", "5 dl drakfrukt"]);
  await chooseRecipe(account, "Bbb nästa vecka", ["1 kg potatis"], { week: nextWeek });
  const store_id = await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "potatis", size: [1, "kg"], price: 11 }]);
  await call(account, "corrected_prices", { ware: "smör", chain: "lidl", store_id, kronor: 50 });
  // The phone has both weeks. Each has a connection of its own.
  for (const open of [() => openList(page, account, "Lidl Exempel"), () => openWeek(page, "nästa vecka"), () => openWeek(page, "den här veckan")]) {
    const isListening = listening(page);
    await open();
    await isListening;
  }
  await expect(row(page, "potatis")).toHaveText("potatis 2 × 1 kg 22 kr");
  await expect(attribution(page)).toBeVisible();

  await setStorePrices(runner, account, false);
  await expect(row(page, "potatis")).toContainText("ca");
  await expect(row(page, "smör")).toHaveText("smör 2 × 500 g Ert pris 100 kr");
  await expect(page.getByText("ca är vårt uppskattade pris.")).toBeVisible();
  await expect(attribution(page)).toHaveCount(0);
  await expect((await openMenu(page, "potatis")).getByRole("button", { name: /^Rätta priset/ })).toBeVisible();
  await expect(sheet(page).getByRole("button", { name: /^Bevaka priset/ })).toHaveCount(0);
  await page.keyboard.press("Escape");
  // It has no price, and the way to choose the store's product is closed.
  await expect((await openMenu(page, "drakfrukt")).getByRole("button", { name: /^Har hemma/ })).toBeVisible();
  for (const choice of ["Rätta priset", "Välj rätt produkt"]) await expect(sheet(page).getByText(choice)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect((await openSum(page)).getByRole("link", { name: "Prisdata från primat.nu" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.context().setOffline(true);
  await openWeek(page, "nästa vecka");
  await expect(row(page, "potatis")).toContainText("ca");
});

test("BR-21-B utan butikernas priser visas inga val som inte fungerar, och gamla länkar säger varför", async ({ page }) => {
  const { account } = await createInvited(await createRunner());
  await signIn(page, account, "familj");
  await expect(estimated(page)).toBeVisible();
  await expect(page.getByRole("link", { name: "Köper ofta" })).toHaveCount(0);
  await goTo(page, "Min profil");
  await expect(page.getByLabel("Namn")).toBeVisible();
  await expect(page.getByText("Notiser om nedsatta varor")).toHaveCount(0);
  for (const path of ["butiker", "koper-ofta"]) {
    await page.goto(path);
    await expect(title(page)).toHaveText("Priserna är uppskattade");
    await expect(page.getByRole("textbox")).toHaveCount(0);
  }
  await expectToWorkOnPhones(page);
  await openTab(page, "Hushåll");
  await expect(estimated(page)).toBeVisible();
});

test("BR-21-B, BR-13-A Hushåll utan butikernas priser ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const { account } = await createInvited(await createRunner(), "Familjen Ek");
  await signIn(page, account, "");
  await openTab(page, "Hushåll");
  await expect(estimated(page)).toBeVisible();
  await expect(page.getByRole("list", { name: "Medlemmar" })).toBeVisible();
  // Taller than while they are loaded.
  await expect(page.getByText(/^Kommer /)).toHaveCount(3);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("family.png", { mask: [page.getByText(/^Version/)] });
  await expectToWorkOnPhones(page);
});
