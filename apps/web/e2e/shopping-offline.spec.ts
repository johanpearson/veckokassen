import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { createAccountInHouseholdOf, createAccountWithHousehold, fillAndSignIn, openTab } from "./accounts";
import { openBasket } from "./basket";
import { box, pressAndSave } from "./check-item";
import { chooseRecipe, suggestNothing } from "./choose-recipe";
import { listening } from "./listening";
import { goToRecipes } from "./list-sheets";
import { goTo, monday, openList, openListOnAnotherPhone, title } from "./open-list";
import { showWholePage } from "./whole-page";

const basket = (page: Page) => page.getByRole("main").getByRole("status");
const items = (page: Page) => page.getByRole("main").getByRole("listitem");
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
const rows = ["1 st gul lök", "600 g drakfrukt", "salt"];
const allRows = ["gul lök 1 kg", "salt", "drakfrukt 600 g"];
const offlineNotice = "Du är utan nät. Listan hämtades 28 december kl. 12:00. Det du ändrar sparas i mobilen och skickas när nätet är tillbaka.";
const unreachableNotice = offlineNotice.replace("Du är utan nät.", "Vi når inte servern.").replace("nätet är tillbaka", "vi når den igen");

const notice = (page: Page) => page.getByRole("alert");
const savedOnPhone = (page: Page) => page.evaluate(() => Object.keys(localStorage));

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

async function openListWithRecipe(page: Page) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", rows);
  await openList(page, account);
  await expect(basket(page)).toHaveText("0 av 3 i korgen");
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  return account;
}
/** From Hem, as when the app is opened from the home screen. */
async function openAppAgain(context: BrowserContext) {
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(2020, 11, 28, 21));
  await page.goto("");
  await openTab(page, "Lista");
  return page;
}

const expireSession = (page: Page) =>
  page.evaluate(() => {
    const key = "veckokassen-auth";
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? "{}"), expires_at: 1 }));
  });
async function pressSignOut(page: Page) {
  await openTab(page, "Hushåll");
  await page.getByRole("link", { name: "Min profil" }).click();
  await page.getByRole("button", { name: "Logga ut" }).click();
}
async function expectSignedOutAndEmpty(page: Page) {
  await expect(title(page)).toHaveText("Logga in");
  // Tries again if the app reloads itself in the middle of the question, as it does after a sign-out.
  await expect(async () => expect(await savedOnPhone(page)).toEqual([])).toPass({ timeout: 5000 });
}

test("BR-7 listan går att läsa utan nät även när appen har stängts, och säger när den hämtades", async ({ page, context }) => {
  await openListWithRecipe(page);
  await pressAndSave(page, "drakfrukt 600 g");
  await expect(notice(page)).toHaveCount(0);
  await page.close();
  await context.setOffline(true);
  const reopened = await openAppAgain(context);
  await openBasket(reopened);
  await expect(items(reopened)).toContainText(allRows, { ignoreCase: true });
  await expect(basket(reopened)).toHaveText("1 av 3 i korgen");
  await expect(box(reopened, "drakfrukt 600 g")).toBeChecked();
  await expect(notice(reopened)).toHaveText(offlineNotice);
  await expectNoAxeErrors(reopened);
  await reopened.evaluate(() => (document.activeElement as HTMLElement).blur());
  await showWholePage(reopened);
  await expect(reopened).toHaveScreenshot("shopping-offline.png");
});

test("BR-7 listan går att läsa utan nät även när inloggningen behöver förnyas", async ({ page, context }) => {
  await openListWithRecipe(page);
  await expireSession(page);
  await page.close();
  await context.setOffline(true);
  const reopened = await openAppAgain(context);
  await expect(items(reopened)).toHaveCount(3);
});

test("BR-7, BR-8 avbockningar utan nät syns direkt, finns kvar när appen har stängts och skickas när nätet är tillbaka", async ({ page, context, browser }) => {
  const account = await openListWithRecipe(page);
  await pressAndSave(page, "salt");
  await context.setOffline(true);
  await expect(notice(page)).toHaveText(offlineNotice);
  await box(page, "drakfrukt 600 g").click();
  await openBasket(page);
  await box(page, "salt").click();
  await expect(basket(page)).toHaveText("1 av 3 i korgen");
  await page.close();

  const reopened = await openAppAgain(context);
  await openBasket(reopened);
  await expect(box(reopened, "drakfrukt 600 g")).toBeChecked();
  await expect(box(reopened, "salt")).not.toBeChecked();
  // The changes are sent from any screen.
  await goToRecipes(reopened);
  const sent = Promise.all(["POST", "DELETE"].map((method) => reopened.waitForResponse((response) => response.url().includes("checked_items") && response.request().method() === method && response.ok())));
  await context.setOffline(false);
  await sent;
  await goTo(reopened, "Till inköpslistan");
  await openBasket(reopened);
  await expect(box(reopened, "drakfrukt 600 g")).toBeChecked();
  await expect(notice(reopened)).toHaveCount(0);

  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(basket(family)).toHaveText("1 av 3 i korgen");
  await openBasket(family);
  await expect(box(family, "drakfrukt 600 g")).toBeChecked();
});

test("BR-8 ändringar av olika varor finns kvar båda, och för samma vara gäller den som kom in sist", async ({ page, context, browser }) => {
  const account = await openListWithRecipe(page);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(basket(family)).toHaveText("0 av 3 i korgen");
  await context.setOffline(true);
  await box(page, "drakfrukt 600 g").click();
  // Checked and then not: the last one is the one that counts.
  await openBasket(page);
  await box(page, "salt").click();
  await box(page, "salt").click();
  await pressAndSave(family, "gul lök 1 kg");
  await pressAndSave(family, "salt");
  await context.setOffline(false);
  await expect(basket(page)).toHaveText("2 av 3 i korgen");
  for (const phone of [page, family]) {
    await phone.reload();
    await expect(basket(phone)).toHaveText("2 av 3 i korgen");
    await expect(box(phone, "salt")).not.toBeChecked();
  }
});

test("BR-7 när servern inte svarar är varan ändå avbockad, och skickas av sig själv när servern är tillbaka", async ({ page }) => {
  await page.clock.install({ time: monday });
  await openListWithRecipe(page);
  await page.route("**/rest/v1/checked_items*", (route) => route.fulfill({ status: 503 }));
  await box(page, "salt").click();
  await expect(notice(page)).toHaveText(unreachableNotice);
  await openBasket(page);
  await expect(box(page, "salt")).toBeChecked();
  await page.unroute("**/rest/v1/checked_items*");
  await page.clock.fastForward(20_000);
  await expect(notice(page)).toHaveCount(0);
  await page.reload();
  await expect(basket(page)).toHaveText("1 av 3 i korgen");
});

test("BR-7 när servern slutar svara mitt i en hämtning säger listan det genast", async ({ page }) => {
  await openListWithRecipe(page);
  const marks = "**/rest/v1/checked_items*";
  await page.route(marks, (route) => route.fulfill({ status: 503 }));
  const fetching = page.waitForRequest(marks);
  // The app fetches the list again when the network is back.
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await fetching;
  await box(page, "salt").click();
  // Sooner than the client's own new tries, which take 7 seconds.
  await expect(notice(page)).toHaveText(unreachableNotice, { timeout: 3000 });
});

test("BR-9-A listan går att läsa när Supabase har pausat projektet och inloggningen behöver förnyas", async ({ page }) => {
  await openListWithRecipe(page);
  await expireSession(page);
  // 540 is Supabase's own "project paused".
  await page.route(/\/(auth|rest)\/v1\//, (route) => route.fulfill({ status: 540, json: {} }));
  await page.reload();
  await expect(items(page)).toHaveCount(3);
  await expect(notice(page)).toHaveText(unreachableNotice, { timeout: 8000 });
});

test("BR-7 listan säger att den är gammal utan att vänta ut ett nät som hänger sig, och varför när nätet försvinner", async ({ page, context }) => {
  await openListWithRecipe(page);
  await page.route("**/rest/v1/**", () => {});
  await page.reload();
  await expect(items(page)).toHaveCount(3);
  await expect(notice(page)).toHaveText(unreachableNotice, { timeout: 8000 });
  await context.setOffline(true);
  await expect(notice(page)).toHaveText(offlineNotice);
});

test("BR-7 en vara som ändras medan den skickas får den senaste ändringen", async ({ page }) => {
  await openListWithRecipe(page);
  let send = () => {};
  const isTimeToSend = new Promise<void>((resolve) => (send = resolve));
  await page.route("**/rest/v1/checked_items*", async (route) => {
    if (route.request().method() === "POST") await isTimeToSend;
    await route.continue();
  });
  await box(page, "salt").click();
  await openBasket(page);
  await box(page, "salt").click();
  const undone = page.waitForResponse((response) => response.request().method() === "DELETE");
  send();
  await undone;
  await expect(box(page, "salt")).not.toBeChecked();
  await page.reload();
  await expect(basket(page)).toHaveText("0 av 3 i korgen");
});

test("BR-7 på ett nät som hänger sig väntar inte varje avbockning på sitt eget försök", async ({ page }) => {
  const isListening = listening(page);
  await openListWithRecipe(page);
  await isListening;
  let tries = 0;
  let answer = () => {};
  const isTimeToAnswer = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/checked_items*", async (route) => {
    tries += 1;
    await isTimeToAnswer;
    await route.fulfill({ status: 503 });
  });
  for (const name of allRows) await box(page, name).click();
  await expect(basket(page)).toHaveText("3 av 3 i korgen");
  answer();
  await expect(notice(page)).toHaveText(unreachableNotice);
  await page.waitForTimeout(500);
  expect(tries).toBe(2);
});

test("BR-7 utan nät och utan sparad lista säger appen det", async ({ page, context }) => {
  // Or the app could start to fill next week before the network is gone.
  await suggestNothing(await openListWithRecipe(page));
  await goToRecipes(page);
  await page.getByRole("button", { name: "Nästa vecka" }).click();
  await context.setOffline(true);
  await goTo(page, "Till inköpslistan");
  await expect(notice(page)).toHaveText("Vi når inte listan. Kontrollera nätet och försök igen.");
  await context.setOffline(false);
  await expect(page.getByText("Listan är tom. Skriv en vara längst ner.")).toBeVisible();
});

test("BR-7 när man loggar ut försvinner listan från mobilen, och väntande ändringar först efter en fråga", async ({ page, context }) => {
  await openListWithRecipe(page);
  await context.setOffline(true);
  await box(page, "salt").click();
  await pressSignOut(page);
  const dialog = page.getByRole("dialog", { name: "Logga ut ändå?" });
  await expect(dialog).toContainText("Det du har ändrat på listan har inte skickats än. Loggar du ut nu försvinner det.");
  await expectNoAxeErrors(page);
  await dialog.getByRole("button", { name: "Avbryt" }).click();
  await expect(dialog).toBeHidden();
  expect(await savedOnPhone(page)).toContain("veckokassen-list");
  await page.getByRole("button", { name: "Logga ut" }).click();
  await dialog.getByRole("button", { name: "Logga ut" }).click();
  await expectSignedOutAndEmpty(page);
});

test("BR-7 utan väntande ändringar frågar appen inte, och listan försvinner ändå från mobilen", async ({ page }) => {
  await openListWithRecipe(page);
  await pressAndSave(page, "salt");
  await pressSignOut(page);
  await expectSignedOutAndEmpty(page);
});

test("BR-7 listan är borta från mobilen direkt vid utloggning, även när servern inte svarar", async ({ page }) => {
  await openListWithRecipe(page);
  await page.route("**/auth/v1/logout*", () => {});
  await pressSignOut(page);
  await expect(title(page)).toHaveText("Logga in");
  expect(await savedOnPhone(page)).toEqual([]);
});

test("BR-8-C den som loggar in efter någon annan ser inte den förras lista och skickar inte dess ändringar", async ({ page, context }) => {
  await openListWithRecipe(page);
  await context.setOffline(true);
  await box(page, "salt").click();
  // The session ends without a sign-out, as when it is too old.
  await page.evaluate(() => localStorage.removeItem("veckokassen-auth"));
  await context.setOffline(false);
  const other = await createAccountWithHousehold();
  await chooseRecipe(other, "Aaa ett", ["salt"]);
  await page.goto("");
  await fillAndSignIn(page, other);
  await openTab(page, "Lista");
  await expect(basket(page)).toHaveText("0 av 1 i korgen");
});
