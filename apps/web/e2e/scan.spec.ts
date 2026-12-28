import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { addStore } from "./add-store";
import { openBasket } from "./basket";
import { chooseRecipe } from "./choose-recipe";
import { haveIt, sheet } from "./list-sheets";
import { monday, openList } from "./open-list";
import { readsBarcodes } from "./reads-barcodes";
import { scan, scanButton, show } from "./scan";
import { expectToWorkOnPhones } from "./works-on-phones";

const salmon = "7310000000017";
const crispbread = "7310000000024";
const box = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`, "iu") });
const basket = (page: Page) => page.getByRole("main").getByRole("status");
const wrong = (page: Page) => page.getByRole("button", { name: "Fel vara" });
const camera = (page: Page) => sheet(page, "Håll streckkoden i rutan");
/** Whether each camera that has been started is still on. */
const camerasOn = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as { cameras: MediaStream[] }).cameras.map((each) => each.getTracks().some(({ readyState }) => readyState === "live")));
async function sayItIsWrong(page: Page, left: string) {
  await wrong(page).click();
  await expect(basket(page)).toHaveText(left);
}
const question = (page: Page) => sheet(page, "Vilken vara är det?");
const answer = (page: Page) => question(page).getByRole("textbox", { name: "Skriv vad det är" });
async function say(page: Page, text: string) {
  await answer(page).fill(text);
  await question(page).getByRole("button", { name: "Lägg i korgen" }).click();
}
const get = async ({ token }: Account, path: string) => (await callSupabase(`/rest/v1/${path}`, {}, token)).json();
const codes = (account: Account) => get(account, "barcodes?select=code,ware&order=code");
const remember = async ({ token }: Account, change: { code: string; ware: string }) => expect((await callSupabase("/rest/v1/barcodes", { method: "POST", body: JSON.stringify(change) }, token)).ok).toBe(true);
/** As under Koppla varorna. */
async function link({ token }: Account, { store_id, ware, gtin }: { store_id: string; ware: string; gtin: string }) {
  const product = { id: gtin, gtin, name: ware, brand: null, amount: 600, unit: "g", isForSale: true };
  const row = { chain: "ica", store_id, ware, hits: [product], is_reviewed: true, product };
  expect((await callSupabase("/rest/v1/store_wares", { method: "POST", body: JSON.stringify(row) }, token)).ok).toBe(true);
}
/** They are fetched last. */
const codesOnPhone = (page: Page) => page.waitForFunction(() => JSON.parse(localStorage.getItem("veckokassen-list") ?? "{}").codes);
/** Salmon and rice, with a price in the store and the code from Koppla varorna. */
async function openListWithSalmon(page: Page) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g laxfilé", "2 dl ris"]);
  const store = await addStore(account, { chain: "ica", name: "ICA Exempel" }, [{ ware: "laxfilé", size: [600, "g"], price: 89 }]);
  await link(account, { store_id: store, ware: "laxfilé", gtin: salmon });
  await openList(page, account, "ICA Exempel");
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
  await codesOnPhone(page);
  return account;
}

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

test("BR-17-A en känd kod bockar av raden utan nät, visar butikens pris och stänger av kameran", async ({ page, context }) => {
  await readsBarcodes(page);
  const account = await openListWithSalmon(page);
  await context.setOffline(true);
  await scan(page, salmon);
  await expect(page.getByText("Laxfilé, 89 kr, ligger i korgen")).toBeVisible();
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
  await expect(camera(page)).toHaveCount(0);
  await expect(scanButton(page)).toBeFocused();
  await openBasket(page);
  await expect(box(page, "laxfilé")).toBeChecked();
  expect(await camerasOn(page)).toEqual([false]);
  await context.setOffline(false);
  await expect.poll(() => get(account, "purchases?select=item,kronor")).toEqual([{ item: "laxfilé", kronor: 89 }]);

  // It is not ticked off again, or put back.
  await scan(page, salmon);
  await expect(page.getByText("Laxfilé ligger redan i korgen")).toBeVisible();
  await expect(box(page, "laxfilé")).toBeChecked();
});

test("BR-17-B en okänd kod väljs från listan, och hushållets andra mobil känner sedan igen den utan nät", async ({ page, browser }) => {
  await readsBarcodes(page);
  const account = await openListWithSalmon(page);
  await scan(page, crispbread);
  await expect(question(page)).toContainText("Vi minns koden till nästa gång.");
  await question(page).getByRole("button", { name: /^Ris/ }).click();
  await openBasket(page);
  await expect(box(page, "ris")).toBeChecked();
  await expect.poll(() => codes(account)).toEqual([{ code: crispbread, ware: "ris" }]);
  await box(page, "ris").click();
  await expect(basket(page)).toHaveText("0 av 2 i korgen");

  const context = await browser.newContext();
  const family = await context.newPage();
  await family.clock.setFixedTime(monday);
  await readsBarcodes(family);
  await openList(family, await createAccountInHouseholdOf(account), "ICA Exempel");
  await expect(basket(family)).toHaveText("0 av 2 i korgen");
  await codesOnPhone(family);
  await context.setOffline(true);
  await scan(family, crispbread);
  await openBasket(family);
  await expect(box(family, "ris")).toBeChecked();
});

test("BR-17-B det man skriver stryks om det står på listan och läggs annars till som köpt, och koden skickas när nätet är tillbaka", async ({ page, context }) => {
  await readsBarcodes(page);
  const account = await openListWithSalmon(page);
  await context.setOffline(true);
  await scan(page, salmon.replace("017", "031"));
  await question(page).getByRole("button", { name: "Lägg i korgen" }).click();
  await expect(question(page).getByRole("alert")).toHaveText("Skriv vad varan är.");
  await expect(answer(page)).toBeFocused();
  await say(page, " Ris ");
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
  await openBasket(page);
  await expect(box(page, "ris")).toBeChecked();

  await scan(page, crispbread);
  await say(page, "2 knäckebröd");
  await expect(page.getByText("Knäckebröd ligger i korgen")).toBeVisible();
  await expect(basket(page)).toHaveText("2 av 3 i korgen");
  await expect(box(page, "knäckebröd 2 st")).toBeChecked();
  // The amount was for today. The phone knows the code at once.
  await scan(page, crispbread);
  await expect(page.getByText("Knäckebröd ligger redan i korgen")).toBeVisible();
  await context.setOffline(false);
  await expect.poll(() => codes(account)).toEqual([{ code: crispbread, ware: "knäckebröd" }, { code: "7310000000031", ware: "ris" }]);
  await expect.poll(() => get(account, "own_items?select=text,place")).toEqual([{ text: "2 knäckebröd", place: "basket" }]);
});

test("BR-17-C en känd vara som inte står på listan läggs till som köpt först efter en fråga, också på en annan lista", async ({ page }) => {
  await readsBarcodes(page);
  const account = await createAccountWithHousehold();
  await remember(account, { code: crispbread, ware: "knäckebröd" });
  await signIn(page, account);
  await openTab(page, "Lista");
  await page.getByRole("button", { name: "Ny lista" }).click();
  await sheet(page).getByRole("textbox").fill("Apoteket");
  await sheet(page).getByRole("button", { name: "Skapa lista" }).click();
  await codesOnPhone(page);
  await scan(page, crispbread);
  const offer = sheet(page, "Knäckebröd står inte på listan");
  await offer.getByRole("button", { name: "Stäng" }).click();
  await expect(basket(page)).toHaveText("0 av 0 i korgen");
  await scanButton(page).click();
  await offer.getByRole("button", { name: "Lägg till som köpt" }).click();
  await expect(basket(page)).toHaveText("1 av 1 i korgen");
  await expect.poll(() => get(account, "purchases?select=item")).toEqual([{ item: "knäckebröd" }]);
  await page.getByRole("button", { name: "Mat", exact: true }).click();
  await expect(basket(page)).toHaveText("0 av 0 i korgen");
});

test("BR-17-B en kod som blev kopplad fel rättas med Fel vara, och det som bockades av kommer tillbaka", async ({ page }) => {
  await readsBarcodes(page);
  const account = await openListWithSalmon(page);
  await scan(page, salmon);
  await sayItIsWrong(page, "0 av 2 i korgen");
  await expect(question(page).getByRole("listitem")).toHaveText([/^Laxfilé 600 g/, /^Ris/]);
  await say(page, "torsk");
  await expect(basket(page)).toHaveText("1 av 3 i korgen");
  await expect.poll(() => codes(account)).toEqual([{ code: salmon, ware: "torsk" }]);
  // What was added is taken away again.
  await sayItIsWrong(page, "0 av 2 i korgen");
  await question(page).getByRole("button", { name: /^Ris/ }).click();
  await expect.poll(() => codes(account)).toEqual([{ code: salmon, ware: "ris" }]);
  await expect.poll(() => get(account, "own_items?select=text")).toEqual([]);
  await openBasket(page);
  await expect(box(page, "ris")).toBeChecked();

  await box(page, "ris").click();
  await remember(account, { code: crispbread, ware: "smör" });
  await page.reload();
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
  await page.waitForFunction(() => localStorage.getItem("veckokassen-list")?.includes("smör"));
  await scan(page, crispbread);
  await sheet(page, "Smör står inte på listan").getByRole("button", { name: "Fel vara" }).click();
  await expect(question(page)).toBeVisible();
});

test("BR-17-A en vara som finns hemma läggs i korgen när den skannas, och Fel vara lägger tillbaka den", async ({ page }) => {
  await readsBarcodes(page);
  await openListWithSalmon(page);
  await (await haveIt(page, "laxfilé")).click();
  await expect(basket(page)).toHaveText("0 av 1 i korgen");
  await scan(page, salmon);
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
  await openBasket(page);
  await expect(box(page, "laxfilé")).toBeChecked();
  await sayItIsWrong(page, "0 av 1 i korgen");
  await question(page).getByRole("button", { name: "Stäng" }).click();
  await expect(page.getByRole("button", { name: /^Lägg tillbaka laxfilé/i })).toBeVisible();
});

test("BR-17-B butikens egna koder kopplas inte, och kameran väntar tills den ser en kod", async ({ page }) => {
  await readsBarcodes(page);
  const account = await openListWithSalmon(page);
  await scan(page, "");
  await expect.poll(() => camerasOn(page)).toEqual([true]);
  await page.waitForTimeout(600);
  await expect(camera(page)).toBeVisible();
  await show(page, "2312345012345");
  await expect(sheet(page, "Butikens egen kod")).toContainText("Bocka av varan på listan i stället.");
  expect(await camerasOn(page)).toEqual([false]);
  expect(await codes(account)).toEqual([]);
});

test("BR-17-D knappen syns inte där webbläsaren inte kan läsa varors streckkoder", async ({ page, browser }) => {
  const account = await openListWithSalmon(page);
  await expect(scanButton(page)).toHaveCount(0);
  const other = await browser.newPage();
  await readsBarcodes(other, { formats: ["qr_code"] });
  await other.clock.setFixedTime(monday);
  await openList(other, account, "ICA Exempel");
  await expect(box(other, "laxfilé")).toBeVisible();
  await expect(scanButton(other)).toHaveCount(0);
});

test("BR-17 nekas kameran säger appen hur man slår på den, och listan fungerar ändå", async ({ page }) => {
  await readsBarcodes(page, { cameraError: "NotAllowedError" });
  await openListWithSalmon(page);
  await scanButton(page).click();
  const denied = sheet(page, "Appen får inte använda kameran");
  await expect(denied).toContainText("Webbplatsinställningar");
  await denied.getByRole("button", { name: "Stäng" }).click();
  await box(page, "ris").click();
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
});

test("BR-17 en kamera som inte startar stänger inte ute någon från listan", async ({ page }) => {
  await readsBarcodes(page, { cameraError: "NotReadableError" });
  await openListWithSalmon(page);
  await scanButton(page).click();
  await expect(sheet(page, "Kameran startade inte")).toContainText("Försök igen.");
});

test("BR-17 kameran stängs av när man stänger eller lämnar skanningen, och bilden lämnar aldrig mobilen", async ({ page }) => {
  await readsBarcodes(page);
  await openListWithSalmon(page);
  // The list can be fetched again meanwhile, but a picture does not fit in that.
  const sent: number[] = [];
  page.on("request", (request) => sent.push(request.postDataBuffer()?.length ?? 0));
  await scanButton(page).click();
  await expect.poll(() => camerasOn(page)).toEqual([true]);
  await page.waitForTimeout(1000);
  expect(Math.max(0, ...sent)).toBeLessThan(1000);
  await page.keyboard.press("Escape");
  await expect.poll(() => camerasOn(page)).toEqual([false]);
  await expect(scanButton(page)).toBeFocused();
  await scanButton(page).click();
  await expect.poll(() => camerasOn(page)).toEqual([false, true]);
  await page.goBack();
  await expect(scanButton(page)).toHaveCount(0);
  expect(await camerasOn(page)).toEqual([false, false]);
});

test("BR-17-B säger databasen nej till koden får man veta det", async ({ page }) => {
  await readsBarcodes(page);
  await openListWithSalmon(page);
  await page.route("**/rest/v1/barcodes*", (route) => route.fulfill({ status: 400 }));
  await scan(page, crispbread);
  await say(page, "ris");
  await expect(page.getByRole("alert")).toHaveText("Ändringen gick inte att spara. Försök igen.");
});

test("BR-17-A går koderna inte att hämta fungerar listan ändå", async ({ page }) => {
  await openListWithSalmon(page);
  await page.route("**/rpc/known_barcodes", (route) => route.fulfill({ status: 404, json: {} }));
  await page.reload();
  await expect(box(page, "laxfilé")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-13-A, BR-17 skanningen ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  await readsBarcodes(page);
  await openListWithSalmon(page);
  await expect(page).toHaveScreenshot("scan-button.png");
  await expectToWorkOnPhones(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await scan(page, "");
  await expect(page).toHaveScreenshot("camera.png");
  await expectToWorkOnPhones(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await show(page, crispbread);
  await expect(question(page)).toBeVisible();
  await expect(page).toHaveScreenshot("unknown-code.png");
  await expectToWorkOnPhones(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await say(page, "knäckebröd");
  await expect(wrong(page)).toBeVisible();
  await expect(page).toHaveScreenshot("scanned.png");
  await openBasket(page);
  await box(page, "knäckebröd").click();
  await page.getByRole("button", { name: /^Mer om knäckebröd/ }).click();
  await sheet(page).getByRole("button", { name: /^Ta bort från listan/ }).click();
  await scanButton(page).click();
  await expect(sheet(page, "Knäckebröd står inte på listan")).toBeVisible();
  await expect(page).toHaveScreenshot("not-on-list.png");
  await expectToWorkOnPhones(page);
});
