import { type Browser, expect, type Page, test, type WebSocketRoute } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { type Account, callSupabase, createAccount, createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { openBasket } from "./basket";
import { box, pressAndSave } from "./check-item";
import { call, chooseRecipe, thisWeek } from "./choose-recipe";
import { listening } from "./listening";
import { monday, openList, openListOnAnotherPhone } from "./open-list";

const items = (page: Page) => page.getByRole("main").getByRole("listitem");
const live = { timeout: 2000 };
const rows = ["1 st gul lök", "600 g drakfrukt", "salt"];

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

/** Both have the list open, and the first change has reached the other phone. */
async function openTwoPhones(page: Page, browser: Browser) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", rows);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  const isListening = listening(page);
  await openList(page, account);
  await isListening;
  await expect(items(family)).toHaveCount(3);
  // The phone hears its own change too, and fetches again. A later change must not come along with that.
  const fetchedAgain = page.waitForResponse((response) => response.url().includes("/rest/v1/checked_items") && response.request().method() === "GET");
  await pressAndSave(page, "gul lök 1 kg");
  await fetchedAgain;
  for (const phone of [page, family]) await openBasket(phone);
  await expect(box(family, "gul lök 1 kg")).toBeChecked();
  return { account, family };
}

const checkOnServer = (account: Account, item: string, quantity: string) => call(account, "checked_items", { week: thisWeek, item, quantity });

test("BR-8-B, V5 en avbockning syns på den andra mobilen inom 2 sekunder, åt båda hållen", async ({ page, browser }) => {
  const { family } = await openTwoPhones(page, browser);
  await box(page, "drakfrukt 600 g").click();
  await expect(box(family, "drakfrukt 600 g")).toBeChecked(live);
  await box(family, "drakfrukt 600 g").click();
  await expect(box(page, "drakfrukt 600 g")).not.toBeChecked(live);
  await expect(page.getByRole("main").getByRole("status")).toHaveText("1 av 3 i korgen");
});

test("BR-8-B listan ändras på den andra mobilen inom 2 sekunder när veckans recept eller antal som äter ändras", async ({ page, browser }) => {
  const { account, family } = await openTwoPhones(page, browser);
  await chooseRecipe(account, "Aaa två", ["400 g drakfrukt"]);
  await expect(box(family, "drakfrukt 1 kg")).toBeVisible(live);
  await call(account, "rpc/change_week_plan", { week: thisWeek, change: { adults: 4 } });
  await expect(box(family, "drakfrukt 2 kg")).toBeVisible(live);
  expect((await callSupabase(`/rest/v1/week_recipes?week=eq.${thisWeek}`, { method: "DELETE" }, account.token)).ok).toBe(true);
  await expect(items(family)).toHaveCount(0, live);
});

test("BR-8-B det som ändras medan mobilen är utan nät syns när nätet är tillbaka, och sedan är listan live igen", async ({ page, context, browser }) => {
  const { family } = await openTwoPhones(page, browser);
  await context.setOffline(true);
  await pressAndSave(family, "salt");
  await expect(box(page, "salt")).not.toBeChecked();
  await context.setOffline(false);
  await expect(box(page, "salt")).toBeChecked();
  await pressAndSave(family, "drakfrukt 600 g");
  await expect(box(page, "drakfrukt 600 g")).toBeChecked();
});

test("BR-8-B efter vila hämtas listan igen, och en anslutning som har dött ersätts", async ({ page, browser }) => {
  const sockets: WebSocketRoute[] = [];
  let isDead = false;
  await page.routeWebSocket(/\/realtime\/v1\//, (socket) => {
    const isFirst = sockets.push(socket) === 1;
    const server = socket.connectToServer();
    // What a phone sees after a rest: the connection looks open, but nothing arrives.
    for (const [from, to] of [[socket, server], [server, socket]] as const) {
      from.onMessage((message) => {
        if (!isFirst || !isDead) to.send(message);
      });
    }
  });
  const { account } = await openTwoPhones(page, browser);
  isDead = true;
  await checkOnServer(account, "salt", "");
  await page.waitForTimeout(1000);
  await expect(box(page, "salt")).not.toBeChecked();
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(box(page, "salt")).toBeChecked();
  await expect.poll(() => sockets.length).toBe(2);
  await checkOnServer(account, "drakfrukt", "600 g");
  await expect(box(page, "drakfrukt 600 g")).toBeChecked();
});

test("BR-8-C ett annat hushåll och ett konto utan hushåll får inga ändringar från Realtime", async () => {
  const account = await createAccountWithHousehold();
  const { VITE_SUPABASE_URL: url = "", VITE_SUPABASE_KEY: key = "" } = process.env;
  /** Listens the way anyone with an account can. */
  const listen = async (listener: Account, topic: string, { isPrivate = true } = {}) => {
    const heard: string[] = [];
    const client = createClient(url, key, { accessToken: async () => listener.token });
    await client.realtime.setAuth();
    const channel = client.channel(topic, { config: { private: isPrivate } }).on("broadcast", { event: "*" }, ({ event }) => heard.push(event));
    const status = await new Promise<string>((resolve) => channel.subscribe(resolve));
    return { heard, status, channel, stop: () => client.removeAllChannels() };
  };
  const [other, homeless] = [await createAccountWithHousehold(), await createAccount()];
  const member = await listen(account, account.id);
  // At the same time, since Realtime waits five seconds before it refuses.
  const [open, ...strangers] = await Promise.all([listen(other, account.id, { isPrivate: false }), listen(other, other.id), listen(homeless, homeless.id), listen(other, account.id), listen(homeless, account.id)]);
  expect(member.status).toBe("SUBSCRIBED");
  // Another account's topic is refused. Without "private" anyone may join, but the household's messages are not sent there.
  expect([open, ...strangers].map(({ status }) => status)).toEqual(["SUBSCRIBED", "SUBSCRIBED", "SUBSCRIBED", "CHANNEL_ERROR", "CHANNEL_ERROR"]);

  await checkOnServer(account, "salt", "");
  await expect.poll(() => member.heard).toEqual(["checked_items"]);
  // Nobody can pretend that the list has changed either.
  await member.channel.send({ type: "broadcast", event: "forged", payload: {} });
  await open.channel.send({ type: "broadcast", event: "forged", payload: {} });
  await checkOnServer(account, "peppar", "");
  await expect.poll(() => member.heard).toEqual(["checked_items", "checked_items"]);
  expect([open, ...strangers].flatMap(({ heard }) => heard)).toEqual([]);
  await Promise.all([member, open, ...strangers].map(({ stop }) => stop()));
});

test("BR-8-B när bara anslutningen bryts ansluter appen igen och hämtar det som ändrades under tiden", async ({ page, browser }) => {
  const sockets: WebSocketRoute[] = [];
  await page.routeWebSocket(/\/realtime\/v1\//, (socket) => {
    sockets.push(socket);
    socket.connectToServer();
  });
  const { account } = await openTwoPhones(page, browser);
  await sockets[0]?.close({ code: 1012 });
  await checkOnServer(account, "salt", "");
  await expect(box(page, "salt")).toBeChecked();
  expect(sockets.length).toBe(2);
});

test("BR-8 en avbockning som inte gick att spara står kvar som fel när någon annan ändrar veckan", async ({ page, browser }) => {
  const { account } = await openTwoPhones(page, browser);
  await page.route("**/rest/v1/checked_items*", (route) => (route.request().method() === "POST" ? route.fulfill({ status: 400 }) : route.continue()));
  await box(page, "salt").click();
  await expect(page.getByRole("alert")).toHaveText("Ändringen gick inte att spara. Försök igen.");
  await chooseRecipe(account, "Aaa två", ["400 g drakfrukt"]);
  await expect(box(page, "drakfrukt 1 kg")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveText("Ändringen gick inte att spara. Försök igen.");
});

test("BR-7 appen säger direkt att mobilen är utan nät, även när en hämtning efter någon annans avbockning hänger sig", async ({ page, context, browser }) => {
  const { family } = await openTwoPhones(page, browser);
  await expect(page.getByRole("alert")).toHaveCount(0);
  const isFetching = page.waitForRequest((request) => request.url().includes("/rest/v1/checked_items") && request.method() === "GET");
  await page.route("**/rest/v1/checked_items*", () => {});
  await pressAndSave(family, "salt");
  await isFetching;
  await context.setOffline(true);
  await expect(page.getByRole("alert")).toContainText("Du är utan nät.", { timeout: 1000 });
});
