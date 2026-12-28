import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { addStore } from "./add-store";
import { basketSummary, openBasket } from "./basket";
import { chooseRecipe } from "./choose-recipe";
import { openMenu, sheet } from "./list-sheets";
import { listening } from "./listening";
import { monday, title } from "./open-list";
import { showWholePage } from "./whole-page";

const lists = (page: Page) => page.getByRole("navigation", { name: "Listor" }).getByRole("button");
const tab = (page: Page, name: string) => lists(page).filter({ hasText: name });
const rows = (page: Page) => page.getByRole("main").getByRole("listitem").locator("label");
const newList = (page: Page) => page.getByRole("button", { name: "Ny lista" });
const listName = (page: Page) => sheet(page).getByRole("textbox", { name: "Vad ska listan heta?" });
const undo = (page: Page) => page.getByRole("button", { name: "Ångra" });
const live = { timeout: 2000 };
const saved = async ({ token }: Account): Promise<{ name: string; own_items: { text: string }[] }[]> => (await callSupabase("/rest/v1/lists?select=name,own_items(text)&order=name", {}, token)).json();

async function write(page: Page, ...texts: string[]) {
  const field = page.getByRole("textbox", { name: "Lägg till en vara" });
  for (const text of texts) {
    await field.fill(text);
    await field.press("Enter");
  }
}
async function writeName(page: Page, name: string) {
  await listName(page).fill(name);
  await sheet(page).getByRole("button", { name: /^(Skapa lista|Spara)$/ }).click();
  await expect(title(page)).toHaveText(name);
}
async function makeList(page: Page, name: string) {
  await newList(page).click();
  await writeName(page, name);
}
async function openListMenu(page: Page, name: string) {
  await page.getByRole("button", { name: `Mer om listan ${name}` }).click();
  return sheet(page, name);
}
const removeList = async (page: Page, name: string) => (await openListMenu(page, name)).getByRole("button", { name: "Ta bort listan" }).click();
const confirmRemoval = (page: Page) => page.getByRole("dialog", { name: /^Ta bort .+\?$/ }).getByRole("button", { name: "Ta bort listan" }).click();
async function rename(page: Page, before: string, name: string) {
  await (await openListMenu(page, before)).getByRole("button", { name: "Byt namn" }).click();
  await expect(listName(page)).toHaveValue(before);
  await writeName(page, name);
}
async function openLists(page: Page, account: Account) {
  await page.clock.setFixedTime(monday);
  await signIn(page, account);
  await openTab(page, "Lista");
  await expect(newList(page)).toBeVisible();
}
async function openHeardLists(page: Page, account: Account) {
  const isListening = listening(page);
  await openLists(page, account);
  await isListening;
}

test("BR-16-D en ny lista och dess varor syns på den andra mobilen inom 2 sekunder, och nytt namn och borttagning likaså", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const family = await browser.newPage();
  await openHeardLists(family, await createAccountInHouseholdOf(account));
  await openHeardLists(page, account);
  await expect(lists(page)).toHaveText(["Mat"]);
  await makeList(page, "Apoteket");
  await expect(sheet(page)).toHaveCount(0);
  await expect(tab(page, "Apoteket")).toHaveAttribute("aria-pressed", "true");
  await expect(tab(page, "Apoteket")).toBeFocused();
  await expect(page.getByText("Listan är tom. Skriv en vara längst ner.")).toBeVisible();
  await expect(lists(family)).toHaveText(["Mat", "Apoteket"], live);
  await expect(tab(family, "Mat")).toHaveAttribute("aria-pressed", "true");
  await tab(family, "Apoteket").click();
  await write(page, "plåster", "2 schampo");
  await expect(rows(family)).toHaveText([/^plåster$/i, /^schampo 2 st$/i], live);

  await rename(page, "Apoteket", "Drogeriet");
  await expect(title(page)).toHaveText("Drogeriet");
  await expect(title(family)).toHaveText("Drogeriet", live);
  await expect(rows(family)).toHaveCount(2);

  await removeList(page, "Drogeriet");
  await confirmRemoval(page);
  await expect(lists(page)).toHaveText(["Mat"]);
  await expect(tab(page, "Mat")).toBeFocused();
  await expect(lists(family)).toHaveText(["Mat"], live);
  expect(await saved(account)).toEqual([]);
});

test("BR-16-D att ta bort en lista med varor kräver en bekräftelse, och en tom lista går att få tillbaka", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openLists(page, account);
  await expect(page.getByRole("button", { name: /^Mer om listan/ })).toHaveCount(0);
  await makeList(page, "Apoteket");
  await removeList(page, "Apoteket");
  await expect(page.getByText("Listan Apoteket är borttagen")).toBeVisible();
  await expect(lists(page)).toHaveText(["Mat"]);
  await undo(page).click();
  await expect(title(page)).toHaveText("Apoteket");
  // Also when it is in the basket.
  await write(page, "plåster");
  await page.getByRole("checkbox").click();
  await removeList(page, "Apoteket");
  await expect(page.getByRole("dialog", { name: "Ta bort Apoteket?" })).toContainText("1 vara försvinner för hela hushållet.");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Avbryt" }).click();
  await openBasket(page);
  await expect(rows(page)).toHaveCount(1);
  await expect.poll(() => saved(account)).toEqual([{ name: "Apoteket", own_items: [{ text: "plåster" }] }]);
  await removeList(page, "Apoteket");
  await confirmRemoval(page);
  await expect(lists(page)).toHaveText(["Mat"]);
  await expect(undo(page)).toHaveCount(0);
  await expect.poll(() => saved(account)).toEqual([]);
});

test("BR-16-D bara Mat har receptvaror, butik, pris och summa, och de andra räknas inte in", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await addStore(account, { chain: "ica", name: "ICA Exempel" }, [{ ware: "mjölk", size: [1, "l"], price: 14 }]);
  await chooseRecipe(account, "Aaa ett", ["1 l mjölk"]);
  await openLists(page, account);
  await expect(page.getByRole("banner")).toContainText("14 kr");
  await makeList(page, "Sommarstugan");
  await write(page, "2 mjölk");
  await expect(rows(page)).toHaveText([/^mjölk 2 × 1 l$/i]);
  await expect(page.getByRole("main").getByRole("status")).toHaveText("0 av 1 i korgen");
  await expect(page.getByText(/\d kr/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Vecka \d+$/ })).toHaveCount(0);
  await expect(page.getByText("ICA Exempel")).toHaveCount(0);
  await expect((await openMenu(page, "mjölk")).getByRole("listitem")).toHaveText([/^Bevaka priset/, /^Ta bort från listan/]);
  await sheet(page).getByRole("button", { name: /^Ta bort från listan/ }).click();
  await undo(page).click();
  await expect(rows(page)).toHaveCount(1);
  await tab(page, "Mat").click();
  await expect(page.getByRole("banner")).toContainText("14 kr");
  await expect(rows(page)).toHaveText([/^mjölk 1 l 14 kr$/i]);
});

test("BR-16-D appen minns vilken lista som visades senast, men Hem visar och öppnar Mat", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 dl ris"]);
  await openLists(page, account);
  await makeList(page, "Apoteket");
  await write(page, "plåster", "schampo");
  await page.reload();
  await expect(title(page)).toHaveText("Apoteket");
  await openTab(page, "Hem");
  await openTab(page, "Lista");
  await expect(rows(page)).toHaveCount(2);
  await openTab(page, "Hem");
  await page.getByRole("link", { name: "1 vara kvar att handla" }).click();
  await expect(title(page)).toHaveText("Inköpslista");
  await expect(tab(page, "Mat")).toHaveAttribute("aria-pressed", "true");
});

test("BR-16-D utan nät går det att skapa, döpa om, fylla och ta bort listor, och allt skickas när nätet är tillbaka", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await openLists(page, account);
  await makeList(page, "Bygg");
  await write(page, "skruv");
  await expect.poll(() => saved(account)).toEqual([{ name: "Bygg", own_items: [{ text: "skruv" }] }]);
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await context.setOffline(true);
  await write(page, "spik");
  await removeList(page, "Bygg");
  await confirmRemoval(page);
  await makeList(page, "Apotek");
  await write(page, "plåster");
  await rename(page, "Apotek", "Apoteket");
  await page.close();

  const reopened = await context.newPage();
  await reopened.clock.setFixedTime(monday);
  await reopened.goto("");
  await openTab(reopened, "Lista");
  await expect(title(reopened)).toHaveText("Apoteket");
  await expect(reopened.getByRole("alert")).toContainText("Du är utan nät.");
  await expect(rows(reopened)).toHaveText([/^plåster$/i]);
  // The first answer is lost, so the list is sent again.
  let lost = 0;
  await reopened.route("**/rest/v1/lists*", async (route) => {
    if (route.request().method() !== "POST" || lost > 0) return route.continue();
    lost += 1;
    await route.fetch();
    await route.fulfill({ status: 503 });
  });
  await context.setOffline(false);
  await expect.poll(() => lost).toBe(1);
  await reopened.evaluate(() => dispatchEvent(new Event("online")));
  await expect.poll(() => saved(account)).toEqual([{ name: "Apoteket", own_items: [{ text: "plåster" }] }]);
  await expect(reopened.getByRole("alert")).toHaveCount(0);
  await expect(lists(reopened)).toHaveText(["Mat", "Apoteket"]);
});

test("BR-16-D ett nytt namn utan nät får inte tillbaka en lista som någon annan har tagit bort", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await openHeardLists(page, account);
  await makeList(page, "Apoteket");
  await expect.poll(async () => (await saved(account)).length).toBe(1);
  await context.setOffline(true);
  await rename(page, "Apoteket", "Drogeriet");
  await callSupabase("/rest/v1/lists?name=eq.Apoteket", { method: "DELETE" }, account.token);
  await context.setOffline(false);
  await expect(lists(page)).toHaveText(["Mat"]);
  expect(await saved(account)).toEqual([]);
});

test("BR-16-D en vara på en ny lista kommer fram även när listan skapas medan en annan vara skickas", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openHeardLists(page, account);
  const { promise: isReleased, resolve: release } = Promise.withResolvers<void>();
  await page.route("**/rest/v1/own_items*", async (route) => {
    if (route.request().method() === "POST") await isReleased;
    await route.continue();
  });
  const isSending = page.waitForRequest((request) => request.url().includes("/own_items") && request.method() === "POST");
  await write(page, "kaffe");
  await isSending;
  await makeList(page, "Apoteket");
  await write(page, "plåster");
  release();
  await expect.poll(() => saved(account)).toEqual([{ name: "Apoteket", own_items: [{ text: "plåster" }] }]);
  await expect(rows(page)).toHaveText([/^plåster$/i]);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-16-D en lista måste ha ett namn", async ({ page }) => {
  await openLists(page, await createAccountWithHousehold());
  await newList(page).click();
  await expect(listName(page)).toBeFocused();
  // The style of the tabs must not reach the sheet.
  const widthOf = async (part: Locator) => (await part.boundingBox())?.width;
  expect(await widthOf(sheet(page).getByRole("button", { name: "Skapa lista" }))).toBe(await widthOf(listName(page)));
  await listName(page).fill("  ");
  await listName(page).press("Enter");
  await expect(sheet(page).getByRole("alert")).toHaveText("Skriv vad listan ska heta.");
  await expect(listName(page)).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(lists(page)).toHaveText(["Mat"]);
});

test("BR-16-D, BR-13-A långa namn och många listor gör inte sidan bredare än skärmen, och den valda listan syns", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openLists(page, account);
  const longName = "Byggvaruhusetochträdgårdsmästarenihamnen";
  for (const name of ["Apoteket", "Bygg och trädgård", "Djuraffären", longName, "Sommarstugan"]) await makeList(page, name);
  await page.setViewportSize({ width: 360, height: 740 });
  await tab(page, longName).click();
  await page.reload();
  await expect(title(page)).toHaveText(longName);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await expect(tab(page, longName)).toBeInViewport({ ratio: 0.99 });
  await expect(newList(page)).toBeInViewport({ ratio: 0.99 });
  for (const button of [tab(page, longName), newList(page), page.getByRole("button", { name: /^Mer om listan/ })]) {
    const { width = 0, height = 0 } = (await button.boundingBox()) ?? {};
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
  await openListMenu(page, longName);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("BR-13-A listflikarna, en egen lista och dess meny ser ut som senast godkända skärmbild, utan axe-fel", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openLists(page, account);
  await makeList(page, "Apoteket");
  await write(page, "plåster", "schampo", "2 tandkräm");
  await page.getByRole("checkbox").first().click();
  await expect(page.getByRole("main").getByRole("status")).toHaveText("1 av 3 i korgen");
  await expect(basketSummary(page)).toHaveText("I korgen 1");
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await showWholePage(page);
  await expect(page).toHaveScreenshot("own-list.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await openListMenu(page, "Apoteket");
  await expect(page).toHaveScreenshot("list-menu.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
