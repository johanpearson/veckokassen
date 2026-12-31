import { expect, type Locator, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn, tabs } from "./accounts";
import { noticesOn } from "./delivered-notices";
import { title } from "./open-list";
import { openProfile } from "./open-profile";
import { isListening, usePushService } from "./push-service";
import { expectToWorkOnPhones } from "./works-on-phones";

const offers = (page: Page) => page.getByRole("switch", { name: "Notiser om nedsatta varor" });
const list = (page: Page) => page.getByRole("switch", { name: "Notiser om inköpslistan" });
const isOn = async (page: Page, about: { offers: boolean; list: boolean }) => {
  await expect(offers(page)).toHaveAttribute("aria-checked", String(about.offers));
  await expect(list(page)).toHaveAttribute("aria-checked", String(about.list));
};
async function turn(page: Page, toggle: Locator, next: Parameters<typeof isOn>[1]) {
  await toggle.click();
  await isOn(page, next);
}
async function turnOnBoth(page: Page) {
  await usePushService(page);
  await openProfile(page, await createAccountWithHousehold());
  await turn(page, list(page), { offers: false, list: true });
  await turn(page, offers(page), { offers: true, list: true });
}
const choicesOf = async ({ token }: Account) => (await callSupabase("/rest/v1/members?select=wants_offers,wants_list", {}, token)).json();
const listId = "dddddddd-0000-4000-8000-00000000000a";
const makeList = async ({ token }: Account, name: string) => expect((await callSupabase("/rest/v1/lists", { method: "POST", body: JSON.stringify({ id: listId, name }) }, token)).status).toBe(201);
const shownTab = (page: Page) => tabs(page).locator("[aria-current=page]");

test("BR-22-D notiser om inköpslistan har ett eget reglage, avstängt från början, och de två påverkar inte varandra", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  await openProfile(page, account);
  await isOn(page, { offers: false, list: false });
  await turn(page, list(page), { offers: false, list: true });
  expect(await choicesOf(account)).toEqual([{ wants_offers: false, wants_list: true }]);
  await turn(page, offers(page), { offers: true, list: true });
  await page.reload();
  await isOn(page, { offers: true, list: true });
  await expectToWorkOnPhones(page);

  await turn(page, list(page), { offers: true, list: false });
  expect(await choicesOf(account)).toEqual([{ wants_offers: true, wants_list: false }]);
  expect(await isListening(page)).toBe(true);
  // The phone is only forgotten when both are off.
  await turn(page, offers(page), { offers: false, list: false });
  expect(await (await callSupabase("/rest/v1/phones?select=endpoint", {}, account.token)).json()).toEqual([]);
  expect(await isListening(page)).toBe(false);
});

test("BR-22-D det som har ändrats på en annan mobil är kvar när man ändrar det andra reglaget", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  await openProfile(page, account);
  await turn(page, offers(page), { offers: true, list: false });
  runSql(`update public.members set wants_list = true where user_id = '${account.id}'`);
  await turn(page, offers(page), { offers: false, list: true });
  expect(await isListening(page)).toBe(true);
});

test("BR-22-D reglaget för listan finns även utan butikernas priser", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  runSql(`update public.households set has_store_prices = false where id = (select household_id from public.members where user_id = '${account.id}')`);
  await openProfile(page, account);
  await expect(offers(page)).toHaveCount(0);
  await list(page).click();
  await expect(list(page)).toHaveAttribute("aria-checked", "true");
  expect(await choicesOf(account)).toEqual([{ wants_offers: false, wants_list: true }]);
});

test("BR-22-D utan nät säger appen att valet inte sparades, och reglaget står kvar", async ({ page, context }) => {
  await turnOnBoth(page);
  await context.setOffline(true);
  await list(page).click();
  await expect(page.getByRole("alert")).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
  await isOn(page, { offers: true, list: true });
});

for (const [how, lose, regain] of [
  ["utan nät", (page: Page) => page.context().setOffline(true), (page: Page) => page.context().setOffline(false)],
  ["när databasen svarar med ett fel", (page: Page) => page.route("**/rest/v1/members*phones*", (route) => route.fulfill({ status: 400, json: {}, headers: { "access-control-allow-origin": "*" } })), (page: Page) => page.unroute("**/rest/v1/members*phones*")],
] as const) {
  test(`BR-22-D öppnas profilen ${how} visas inga reglage, så att inget slås av av misstag`, async ({ page }) => {
    await turnOnBoth(page);
    await page.evaluate(async () => void (await navigator.serviceWorker.ready));
    await lose(page);
    await page.reload();
    await expect(page.getByText("Notiser om inköpslistan")).toBeVisible();
    // Long enough for a wrong answer to be shown.
    await page.waitForTimeout(1000);
    await expect(page.getByRole("switch")).toHaveCount(0);
    await regain(page);
    // The browser says so when the network is back.
    await page.evaluate(() => dispatchEvent(new Event("online")));
    await isOn(page, { offers: true, list: true });
  });
}

test("BR-22-C ett tryck på notisen öppnar rätt lista när appen redan är öppen", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account, "familj");
  // Made after the phone fetched the lists, as when somebody else has just made it.
  await makeList(account, "Apoteket");
  const { deliver, shown, press } = await noticesOn(page, context);
  await deliver({ title: "Johan har ändrat Apoteket", body: "Nytt: plåster", listId });
  await expect.poll(shown).toEqual(["Johan har ändrat Apoteket | Nytt: plåster"]);
  await press();
  await expect(title(page)).toHaveText("Apoteket");
  await expect(shownTab(page)).toHaveText("Lista");
  await deliver({ title: "Johan har ändrat Mat", body: "Nytt: mjölk", listId: null });
  await expect.poll(shown).toEqual(["Johan har ändrat Mat | Nytt: mjölk"]);
  await press();
  await expect(title(page)).toHaveText("Inköpslista");
});

test("BR-22-C från notisen öppnas rätt lista när appen är stängd, och bara den gången", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await makeList(account, "Apoteket");
  await signIn(page, account, "familj");
  const opened = await context.newPage();
  await opened.goto(`?lista=${listId}`);
  await expect(title(opened)).toHaveText("Apoteket");
  await opened.getByRole("navigation", { name: "Listor" }).getByRole("button", { name: "Mat" }).click();
  await opened.reload();
  await expect(title(opened)).toHaveText("Inköpslista");
  await opened.goBack();
  await expect(shownTab(opened)).toHaveText("Hem");
  await opened.reload();
  await expect(shownTab(opened)).toHaveText("Hem");
});

test("BR-22-C finns listan inte längre öppnas Mat, och en notis om Mat öppnar Mat", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account, "familj");
  for (const address of [`?lista=${listId}`, "?lista="]) {
    const opened = await context.newPage();
    await opened.goto(address);
    await expect(title(opened)).toHaveText("Inköpslista");
    await openTab(opened, "Hem");
  }
});

test("BR-22-B bara en medlem får skicka, och bara till det egna hushållet", async () => {
  const account = await createAccountWithHousehold();
  await createAccountInHouseholdOf(account);
  const tell = (body: object, token?: string) => callSupabase("/functions/v1/meddela-listan", { method: "POST", body: JSON.stringify({ listId: null, memberId: null, text: "Nytt: mjölk", ...body }) }, token);
  expect((await tell({})).status).toBe(401);
  expect((await tell({}, (await createAccount()).token)).status).toBe(403);
  expect((await tell({ text: "" }, account.token)).status).toBe(400);
  // The local Supabase has no PUSH_KEY, so nothing can be sent from here.
  expect(await (await tell({}, account.token)).json()).toEqual({ problem: "noKey" });
});
