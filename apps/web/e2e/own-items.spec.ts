import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { addStore } from "./add-store";
import { basketSummary, openBasket } from "./basket";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { openMenu, openWeeks, sheet } from "./list-sheets";
import { listening } from "./listening";
import { monday, openList } from "./open-list";
import { showWholePage } from "./whole-page";

const field = (page: Page) => page.getByRole("textbox", { name: "Lägg till en vara" });
const rows = (page: Page) => page.getByRole("main").getByRole("listitem").locator("label");
const basket = (page: Page) => page.getByRole("main").getByRole("status");
const box = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`, "iu") });
const live = { timeout: 2000 };
async function write(page: Page, ...texts: string[]) {
  for (const text of texts) {
    await field(page).fill(text);
    await field(page).press("Enter");
  }
}
const saved = async ({ token }: Account): Promise<{ text: string; place: string | null; marked_on: string | null }[]> => (await callSupabase("/rest/v1/own_items?select=text,place,marked_on&order=text", {}, token)).json();
const remove = async (page: Page, ware: string) => (await openMenu(page, ware)).getByRole("button", { name: /^Ta bort från listan/ }).click();
const undo = (page: Page) => page.getByRole("button", { name: "Ångra" });

async function openAgainNextDay(page: Page) {
  await page.clock.setFixedTime(new Date(2020, 11, 29, 8));
  await page.reload();
}
const placesOf = async (account: Account) => (await saved(account)).map(({ place }) => place);
/** Without a look at the recipes, which would fill the week. */
async function openEmptyList(page: Page, account: Account) {
  await page.clock.setFixedTime(monday);
  await signIn(page, account);
  await openTab(page, "Lista");
}

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

test("BR-16-A utan planerad vecka syns det man skriver på den andra mobilen inom 2 sekunder, och avbockat och borttaget likaså", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const family = await browser.newPage();
  const isListening = listening(family);
  await openEmptyList(family, await createAccountInHouseholdOf(account));
  await isListening;
  await openEmptyList(page, account);
  await expect(page.getByText("Listan är tom. Skriv en vara längst ner.")).toBeVisible();
  await write(page, "2 kaffe", "Tandkräm");
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue("");
  await expect(page.getByText("Tandkräm ligger på listan")).toBeVisible();
  await expect(rows(family)).toHaveText([/^kaffe 2 st ca 130\skr Egen vara$/i, /^tandkräm ca 25\skr Egen vara$/i], live);
  await expect(family.getByRole("heading", { level: 2 })).toHaveText(["Skafferi och frys", "Övrigt"]);
  await expect(page.getByText("Listan är tom")).toHaveCount(0);
  await box(page, "kaffe").click();
  await expect(basket(family)).toHaveText("1 av 2 i korgen", live);
  await openBasket(family);
  await expect(box(family, "kaffe")).toBeChecked(live);
  await remove(family, "tandkräm");
  await openBasket(page);
  await expect(rows(page)).toHaveCount(1, live);
});

test("BR-16-A det man skriver utan nät finns kvar när appen har stängts, skickas när nätet är tillbaka och blir aldrig dubbelt", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await openEmptyList(page, account);
  await expect(page.getByText("Listan är tom")).toBeVisible();
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await context.setOffline(true);
  await write(page, "kaffe", "3 bananer");
  await box(page, "bananer").click();
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
  await page.close();

  const reopened = await context.newPage();
  await reopened.clock.setFixedTime(new Date(2020, 11, 28, 21));
  await reopened.goto("");
  await openTab(reopened, "Lista");
  await expect(basket(reopened)).toHaveText("1 av 2 i korgen");
  // Next week has never been fetched, but what the household has written is there.
  await (await openWeeks(reopened)).getByRole("link", { name: /nästa vecka/ }).click();
  await expect(reopened.getByRole("alert")).toContainText("Vi når inte listan.");
  await openBasket(reopened);
  await expect(rows(reopened)).toHaveCount(2);

  // The first answer is lost, so everything is sent again.
  let lost = 0;
  await reopened.route("**/rest/v1/own_items*", async (route) => {
    if (route.request().method() !== "POST" || lost > 0) return route.continue();
    lost += 1;
    await route.fetch();
    await route.fulfill({ status: 503 });
  });
  await context.setOffline(false);
  await expect.poll(() => lost).toBe(1);
  await reopened.evaluate(() => dispatchEvent(new Event("online")));
  await expect.poll(() => saved(account)).toEqual([{ text: "3 bananer", place: "basket", marked_on: "2020-12-28" }, { text: "kaffe", place: null, marked_on: null }]);
  await reopened.reload();
  await openBasket(reopened);
  await expect(rows(reopened)).toHaveCount(2);
});

test("BR-16-A säger databasen nej får man veta det", async ({ page }) => {
  const isListening = listening(page);
  await openEmptyList(page, await createAccountWithHousehold());
  await isListening;
  await page.route("**/rest/v1/own_items*", (route) => (route.request().method() === "POST" ? route.fulfill({ status: 400 }) : route.continue()));
  await write(page, "kaffe");
  await expect(page.getByRole("alert")).toHaveText("Ändringen gick inte att spara. Försök igen.");
  await expect(rows(page)).toHaveCount(0);
});

test("BR-16-A skickas en vara igen ändrar det inte vad någon annan har gjort med den", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const isListening = listening(page);
  await openEmptyList(page, account);
  await isListening;
  // It is saved, but the answer is lost. Then someone else buys it.
  await page.route("**/rest/v1/own_items*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await callSupabase("/rest/v1/own_items?text=eq.kaffe", { method: "PATCH", body: JSON.stringify({ place: "basket", marked_on: "2020-12-28" }) }, account.token);
    await route.fulfill({ status: 503 });
  });
  await write(page, "kaffe");
  await expect(page.getByRole("alert")).toContainText("Vi når inte servern.");
  await page.unroute("**/rest/v1/own_items*");
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await openBasket(page);
  await expect(box(page, "kaffe")).toBeChecked();
  expect(await saved(account)).toEqual([{ text: "kaffe", place: "basket", marked_on: "2020-12-28" }]);
});

test("BR-16-B egna varor syns i båda veckorna och är kvar nästa dag, men inte det som är avbockat", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await openEmptyList(page, account);
  await write(page, "kaffe", "tvål");
  await box(page, "tvål").click();
  await (await openWeeks(page)).getByRole("link", { name: /nästa vecka/ }).click();
  await openBasket(page);
  await expect(rows(page)).toHaveText([/^kaffe/i, /^tvål/i]);
  await expect(box(page, "tvål")).toBeChecked();
  await expect.poll(() => placesOf(account)).toEqual([null, "basket"]);
  // Also on a phone that has not heard anything since yesterday.
  await openAgainNextDay(page);
  await expect(rows(page)).toHaveText([/^kaffe/i]);
  await expect(basketSummary(page)).toHaveCount(0);
  const family = await browser.newPage();
  await family.clock.setFixedTime(new Date(2020, 11, 29, 8));
  await signIn(family, account);
  await openTab(family, "Lista");
  await expect(rows(family)).toHaveText([/^kaffe/i]);
  await expect(basketSummary(family)).toHaveCount(0);
});

test("BR-16-B finns ett pris i butiken eller hos oss visas det och räknas in, annars syns varan utan pris", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await addStore(account, { chain: "ica", name: "ICA Exempel" }, [{ ware: "mjölk", size: [1, "l"], price: 14 }]);
  await openEmptyList(page, account);
  await write(page, "2 mjölk", "smör", "tandkräm", "xylofon");
  await expect(rows(page)).toHaveText([/^mjölk 2 × 1 l 28\skr Egen vara$/i, /^smör 500 g ca \d+\skr Egen vara$/i, /^tandkräm ca 25\skr Egen vara$/i, /^xylofon Egen vara$/i]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ICA Exempel");
  await page.getByRole("banner").getByRole("button").click();
  await expect(sheet(page)).toContainText("1 vara saknar pris och är inte med i summan.");
});

test("BR-16-C en egen vara som också finns i ett recept står på en egen rad, om inte mängden säkert kan läggas till", async ({ page }) => {
  const account = await createAccountWithHousehold();
  // On Monday and Tuesday, so that the milk is still needed the next day.
  await chooseRecipe(account, "Aaa ett", ["2 dl ris"]);
  await chooseRecipe(account, "Aaa två", ["1 l mjölk"]);
  await openList(page, account);
  await write(page, "mjölk");
  await expect(rows(page)).toHaveText([/^mjölk 1 l ca 15\skr$/i, /^mjölk 1 l ca 15\skr Egen vara$/i, /^ris/i]);
  // Each is pressed for itself.
  await box(page, "mjölk 1 l ca 15 kr Egen vara").click();
  await expect(basket(page)).toHaveText("1 av 3 i korgen");
  await openBasket(page);
  await expect(rows(page)).toHaveText([/^mjölk 1 l ca 15\skr$/i, /^ris/i, /Egen vara$/]);
  await page.getByRole("button", { name: "Mer om mjölk 1 l, egen vara" }).click();
  await sheet(page).getByRole("button", { name: /^Ta bort från listan/ }).click();
  await expect(rows(page)).toHaveText([/^mjölk 1 l ca 15\skr$/i, /^ris/i]);

  await write(page, "1 l mjölk");
  await expect(rows(page)).toHaveText([/^mjölk 2 × 1 l ca 30\skr Till recept och det ni skrev själva$/i, /^ris/i]);
  await box(page, "mjölk").click();
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
  await expect.poll(() => placesOf(account)).toEqual(["basket"]);
  // The recipe's part stays in the basket the next day.
  await openAgainNextDay(page);
  await openBasket(page);
  await expect(box(page, "mjölk 1 l")).toBeChecked();
  // And when it is needed again, only that is left to buy.
  await write(page, "1 l mjölk");
  await expect(rows(page).first()).toHaveText(/^mjölk 1 l ca 15\skr Egen vara$/i);
  await expect(rows(page).first().getByRole("checkbox")).not.toBeChecked();
});

test("BR-16-E Ta bort från listan gäller egna varor och receptvaror, räknas inte som köpt och går att ångra", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const week of ["2020-W53", "2021-W01"]) await chooseRecipe(account, `Aaa ${week}`, ["2 st citron", "2 dl ris"], { week });
  await openList(page, account);
  await write(page, "kaffe");
  await expect(rows(page)).toHaveCount(3);
  for (const name of ["citron", "kaffe"]) {
    await remove(page, name);
    await expect(page.getByText(`${name === "kaffe" ? "Kaffe" : "Citron"} är borttagen, inte köpt`)).toBeVisible();
    await expect(basket(page)).toHaveText("0 av 2 i korgen");
    await undo(page).click();
    await expect(basket(page)).toHaveText("0 av 3 i korgen");
    await expect(undo(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: new RegExp(`^Mer om ${name}`) })).toBeFocused();
  }
  await box(page, "kaffe").click();
  await openBasket(page);
  await remove(page, "kaffe");
  await undo(page).click();
  await expect(box(page, "kaffe")).toBeChecked();
  await remove(page, "citron");
  await remove(page, "kaffe");
  await expect.poll(() => saved(account)).toEqual([]);
  await page.reload();
  await expect(rows(page)).toHaveText([/^ris/i]);
  await expect(page.getByRole("heading", { name: "Har hemma, räknas inte in" })).toHaveCount(0);
  // The next week is another list.
  await (await openWeeks(page)).getByRole("link", { name: /nästa vecka/ }).click();
  await expect(rows(page)).toHaveText([/^citron/i, /^ris/i]);
});

test("BR-16-E, SYN-4-A en egen vara som finns hemma räknas inte in och går att lägga tillbaka, och en tom lista säger inte 0 av 0", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await addStore(account, { chain: "ica", name: "ICA Exempel" }, []);
  await openEmptyList(page, account);
  await write(page, "tandkräm");
  const menu = await openMenu(page, "tandkräm");
  // The stores are only searched for what the recipes need.
  await expect(menu.getByRole("listitem")).toHaveText([/^Har hemma/, /^Bevaka priset/, /^Ta bort från listan/]);
  await menu.getByRole("button", { name: /^Har hemma/ }).click();
  await expect(basket(page)).toHaveText("");
  await page.getByRole("button", { name: "Lägg tillbaka tandkräm" }).click();
  await expect(basket(page)).toHaveText("0 av 1 i korgen");
});

test("BR-5-A egna varor räknas i listans summa men inte mot budgeten, som gäller recepten", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { priceLevel: "budget", budget: 50 });
  await chooseRecipe(account, "Aaa ett", ["1 l mjölk"]);
  await openList(page, account);
  // 15 for the milk, and 65 + 90 for the rest.
  await write(page, "kaffe", "blöjor");
  await expect(rows(page)).toHaveCount(3);
  await expect(page.getByRole("banner")).toContainText("170 kr");
  await expect(page.getByRole("banner")).not.toContainText("budget");
  await page.getByRole("banner").getByRole("button").click();
  await expect(sheet(page)).toContainText("Ca 35 kr kvar av budgeten");
});

test("BR-6-C menyn säger inte att ett ungefärligt pris är butikens", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await addStore(account, { chain: "ica", name: "ICA Exempel" }, []);
  await chooseRecipe(account, "Aaa ett", ["500 g lammfärs"]);
  await openList(page, account);
  await expect(rows(page)).toHaveText([/^lammfärs 500 g ca 90\skr$/i]);
  await expect((await openMenu(page, "lammfärs")).getByRole("button", { name: /^Välj rätt produkt/ })).toHaveText("Välj rätt produkt Om butikens pris saknas eller är fel");
});

test("BR-16-B Rensa veckan rör inte egna varor", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 dl ris", "1 l mjölk"]);
  await openList(page, account);
  await write(page, "mjölk", "kaffe");
  await expect.poll(async () => (await saved(account)).length).toBe(2);
  await openTab(page, "Hem");
  await page.getByRole("button", { name: "Ändra", exact: true }).click();
  await sheet(page).getByRole("button", { name: /^Rensa veckan/ }).click();
  await expect(page.getByText("Veckan är rensad")).toBeVisible();
  await openTab(page, "Lista");
  await expect(rows(page)).toHaveText([/^mjölk 1 l ca 15\skr Egen vara$/i, /^kaffe ca 65\skr Egen vara$/i]);
});

test("BR-13-A listan med egna varor ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 st citron", "600 g laxfilé", "800 g högrev", "1 l mjölk", "2 dl crème fraiche"]);
  await addStore(account, { chain: "ica", name: "ICA Supermarket" }, [
    { ware: "citron", size: [1, "st"], price: 6 },
    { ware: "laxfilé", size: [600, "g"], price: 89, more: { offerPrice: 89, normalPrice: 119 } },
    { ware: "mjölk", size: [1, "l"], price: 14 },
    { ware: "crème fraiche", size: [2, "dl"], price: 16 },
  ]);
  await openList(page, account, "ICA Supermarket");
  await write(page, "mjölk", "2 kaffe", "blöjor strl 4", "tvål");
  await box(page, "tvål").click();
  await expect(basketSummary(page)).toHaveText("I korgen 1");
  await expect(basket(page)).toHaveText("1 av 9 i korgen");
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await showWholePage(page);
  await expect(page).toHaveScreenshot("own-items.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  expect((await field(page).boundingBox())?.height).toBeGreaterThanOrEqual(44);
});
