import { expect, type Page, test } from "@playwright/test";
import { type Account, callFunction, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn, signOut } from "./accounts";
import { openBasket } from "./basket";
import { call, chooseRecipe, suggestNothing } from "./choose-recipe";
import { openMenu, sheet } from "./list-sheets";
import { monday } from "./open-list";
import { expectToWorkOnPhones } from "./works-on-phones";

const tell = (page: Page) => page.getByRole("button", { name: "Meddela", exact: true });
const tellSheet = (page: Page) => sheet(page, "Meddela hushållet");
const message = (page: Page) => tellSheet(page).getByRole("textbox", { name: "Vad har ändrats?" });
const openTell = async (page: Page, text: string) => {
  await tell(page).click();
  await expect(message(page)).toHaveValue(text);
};
const expectText = async (page: Page, text: string) => {
  await openTell(page, text);
  await page.keyboard.press("Escape");
};
const nothingNew = "Inköpslistan är uppdaterad.";
const send = (page: Page) => tellSheet(page).getByRole("button", { name: "Skicka" });
const who = (page: Page, name: string) => tellSheet(page).getByRole("radio", { name: new RegExp(`^${name}`) });
const undo = (page: Page) => page.getByRole("button", { name: "Ångra" });
const box = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`, "iu") });
const latest = (page: Page) => page.locator(".toast");
const showList = (page: Page, name: string) => page.getByRole("navigation", { name: "Listor" }).getByRole("button", { name }).click();

async function write(page: Page, ...texts: string[]) {
  const field = page.getByRole("textbox", { name: "Lägg till en vara" });
  for (const text of texts) {
    await field.fill(text);
    await field.press("Enter");
  }
}
const remove = async (page: Page, ware: string) => (await openMenu(page, ware)).getByRole("button", { name: /^Ta bort från listan/ }).click();

const named = async (account: Account, name: string) => {
  runSql(`update public.members set name = '${name}' where user_id = '${account.id}'`);
  return account;
};
const listenToList = async (account: Account) => {
  expect(await callFunction("save_my_notice_choices", account, { wants_offers: false, wants_list: true })).toBe(true);
  expect(await callFunction("save_my_phone", account, { endpoint: `https://fcm.googleapis.com/${account.id}`, p256dh: "p".repeat(87), auth: "a".repeat(22) })).toBe(true);
};
/** The member's id, for the only one who gets notices. */
const hearerFor = async (account: Account) => ((await callFunction("who_hears_of_list", account)) as { member_id: string; hears: boolean }[]).find(({ hears }) => hears)?.member_id;

/** Anna, with Bo who gets notices about the list and Cleo who does not. */
async function household({ boHears = true } = {}) {
  const anna = await named(await createAccountWithHousehold(), "Anna");
  const bo = await named(await createAccountInHouseholdOf(anna), "Bo");
  await named(await createAccountInHouseholdOf(anna), "Cleo");
  if (boHears) await listenToList(bo);
  return { anna, bo };
}
async function openMat(page: Page, account: Account) {
  await page.clock.setFixedTime(monday);
  await signIn(page, account);
  await openTab(page, "Lista");
}

/** The local Supabase cannot send, so this answers as the function does. Returns what was asked of it. */
async function answerWith(page: Page, json: object, wait?: Promise<void>) {
  const asked: unknown[] = [];
  await page.unroute("**/functions/v1/meddela-listan");
  await page.route("**/functions/v1/meddela-listan", async (route) => {
    if (route.request().method() === "POST") asked.push(route.request().postDataJSON());
    await wait;
    return route.fulfill({ json, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
  });
  return asked;
}

test("BR-22-A Meddela finns alltid, och texten är vad personen själv har lagt till eller tagit bort, för varje lista för sig", async ({ page }) => {
  const { anna, bo } = await household();
  await call(bo, "own_items", { id: crypto.randomUUID(), text: "ost" });
  await openMat(page, anna);
  await expect(box(page, "ost")).toBeVisible();
  // What somebody else has written, and what is ticked off.
  await box(page, "ost").click();
  await openBasket(page);
  await expect(box(page, "ost")).toBeChecked();
  await expectText(page, nothingNew);
  await box(page, "ost").click();

  await remove(page, "ost");
  await expectText(page, "Borttaget: ost.");
  await undo(page).click();
  await expectText(page, nothingNew);
  await write(page, "kaffe");
  await page.getByRole("button", { name: "Ny lista" }).click();
  await sheet(page).getByRole("textbox").fill("Apoteket");
  await sheet(page).getByRole("button", { name: "Skapa lista" }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expectText(page, nothingNew);
  await write(page, "plåster");
  await openTell(page, "Nytt: plåster.");
  await page.keyboard.press("Escape");
  await showList(page, "Mat");
  await page.reload();
  await openTell(page, "Nytt: kaffe.");
});

test("BR-22-A en borttagen rad räknas bara när det finns en egen vara i den", async ({ page }) => {
  const { anna } = await household();
  await suggestNothing(anna);
  await chooseRecipe(anna, "Bananpannkaka", ["4 st banan", "2 st ägg"]);
  await openMat(page, anna);
  await remove(page, "ägg");
  await expect(page.getByText("Ägg är borttagen, inte köpt")).toBeVisible();
  await expectText(page, nothingNew);
  await write(page, "2 bananer");
  await openTell(page, "Nytt: 2 bananer.");
});

test("BR-22-B, BR-22-D Alla är förvalt, arket visar vem som inte går att nå, och appen säger vem notisen gick till", async ({ page }) => {
  const { anna } = await household();
  await openMat(page, anna);
  await write(page, "mjölk", "2 kaffe");
  await openTell(page, "Nytt: mjölk, 2 kaffe.");
  await expect(who(page, "Alla")).toBeChecked();
  await expect(who(page, "Bo")).toBeEnabled();
  await expect(who(page, "Cleo")).toBeDisabled();
  await expect(tellSheet(page).getByText("Har inte notiser om listan påslagna")).toHaveCount(1);
  await expect(page).toHaveScreenshot("tell.png");
  await expectToWorkOnPhones(page);

  const boId = await hearerFor(anna);
  const asked = await answerWith(page, { reached: [boId] });
  await send(page).click();
  await expect(latest(page)).toHaveText("Notisen gick till Bo. Cleo fick den inte.");
  await expect(latest(page)).toBeFocused();
  await expectText(page, nothingNew);

  await remove(page, "mjölk");
  await openTell(page, "Borttaget: mjölk.");
  await who(page, "Bo").check();
  await message(page).fill("Köp inte mjölk");
  await send(page).click();
  await expect(latest(page)).toHaveText("Notisen gick till Bo.");
  expect(asked).toEqual([
    { listId: null, memberId: null, text: "Nytt: mjölk, 2 kaffe." },
    { listId: null, memberId: boId, text: "Köp inte mjölk" },
  ]);
});

test("BR-22-D går ingen att nå säger arket det, och det går inte att skicka", async ({ page }) => {
  const { anna } = await household({ boHears: false });
  await openMat(page, anna);
  await write(page, "mjölk");
  await tell(page).click();
  await expect(tellSheet(page).getByText("Ingen av de andra har notiser om listan påslagna")).toBeVisible();
  await expect(send(page)).toHaveCount(0);
  await expect(page).toHaveScreenshot("tell-nobody.png");
  await expectToWorkOnPhones(page);
});

test("BR-22-E utan nät, vid gränsen och när ingen nåddes säger appen det, behåller ändringarna och skickar inget senare", async ({ page, context }) => {
  const { anna } = await household();
  await openMat(page, anna);
  await write(page, "mjölk");
  await tell(page).click();
  await expect(who(page, "Bo")).toBeEnabled();
  const problem = tellSheet(page).getByRole("alert");
  const asked = await answerWith(page, { problem: "tooMany" });
  await context.setOffline(true);
  await send(page).click();
  await expect(problem).toHaveText("Du är utan nät, så notisen skickades inte. Försök igen när nätet är tillbaka.");
  await context.setOffline(false);
  await page.waitForTimeout(1000);
  expect(asked).toEqual([]);
  await send(page).click();
  await expect(problem).toHaveText("Hushållet har skickat 10 notiser den senaste timmen. Vänta en stund och försök igen.");
  for (const answer of [{ problem: "failed" }, { reached: [] }]) {
    await answerWith(page, answer);
    await send(page).click();
    await expect(problem).toHaveText("Notisen gick inte fram till någon. Försök igen om en stund.");
  }
  await message(page).fill(" ");
  await send(page).click();
  await expect(problem).toHaveText("Skriv vad som har ändrats.");
  await expect(message(page)).toBeFocused();
  await page.reload();
  await openTell(page, "Nytt: mjölk.");
});

test("BR-22-E arket är öppet tills svaret har kommit, så att det syns och notisen inte skickas två gånger", async ({ page }) => {
  const { anna } = await household();
  await openMat(page, anna);
  await write(page, "mjölk");
  await openTell(page, "Nytt: mjölk.");
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  const asked = await answerWith(page, { problem: "failed" }, answered);
  await send(page).click();
  await expect.poll(() => asked).toHaveLength(1);
  await expect(message(page)).not.toBeEditable();
  await page.keyboard.press("Escape");
  await tellSheet(page).getByRole("button", { name: "Stäng" }).click();
  await page.mouse.click(100, 10);
  await tellSheet(page).getByRole("button", { name: "Skickar." }).click();
  answer();
  await expect(tellSheet(page).getByRole("alert")).toHaveText("Notisen gick inte fram till någon. Försök igen om en stund.");
  expect(asked).toHaveLength(1);
  await page.keyboard.press("Escape");
  await expect(tellSheet(page)).toHaveCount(0);
});

test("BR-22-A Meddela syns inte för den som är ensam, och ändringarna raderas vid utloggning", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const answered = page.waitForResponse("**/rpc/who_hears_of_list");
  await openMat(page, account);
  await write(page, "mjölk");
  await answered;
  await expect(box(page, "mjölk")).toBeVisible();
  await expect(tell(page)).toHaveCount(0);
  await listenToList(await createAccountInHouseholdOf(account));
  await page.reload();
  await expect(tell(page)).toBeVisible();

  await signOut(page);
  await openMat(page, account);
  await expect(box(page, "mjölk")).toBeVisible();
  await openTell(page, nothingNew);
});
