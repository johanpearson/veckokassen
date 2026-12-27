import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { acceptInvite, callSupabase, chooseStartTab, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn, tabs } from "./accounts";
import { goTo, title } from "./open-list";
import { showWholePage } from "./whole-page";

const toggle = (page: Page) => page.getByRole("switch", { name: "Notiser om nedsatta varor" });
const isOn = (page: Page, on: boolean) => expect(toggle(page)).toHaveAttribute("aria-checked", String(on));
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const phonesOf = async ({ token }: { token: string }): Promise<{ endpoint: string }[]> => (await callSupabase("/rest/v1/phones?select=endpoint", {}, token)).json();
/** The test browser has no push service, so this stands in for it. answer is what the person says when the phone asks. */
async function usePushService(page: Page, answer: NotificationPermission = "granted") {
  await page.addInitScript((said) => {
    const saved = "test-subscription";
    const subscription = (endpoint: string) => ({ endpoint, toJSON: () => ({ endpoint, keys: { p256dh: "p".repeat(87), auth: "a".repeat(22) } }), unsubscribe: async () => (localStorage.removeItem(saved), true) });
    const read = () => localStorage.getItem(saved);
    Object.defineProperty(Notification, "permission", { get: () => localStorage.getItem("test-permission") ?? "default" });
    Notification.requestPermission = async () => (localStorage.setItem("test-permission", said), said);
    PushManager.prototype.getSubscription = async () => (read() ? subscription(read() ?? "") : null) as PushSubscription | null;
    PushManager.prototype.subscribe = async () => {
      localStorage.setItem(saved, `https://fcm.googleapis.com/fcm/send/${crypto.randomUUID()}`);
      return subscription(read() ?? "") as unknown as PushSubscription;
    };
  }, answer);
}
/** Not read in the page, which is loaded again after signing out. */
const isListening = async (page: Page) => (await page.context().storageState()).origins.some(({ localStorage: saved }) => saved.some(({ name }) => name === "test-subscription"));
async function openProfile(page: Page, account: { email: string }) {
  await signIn(page, account, "familj");
  await goTo(page, "Min profil");
  await expect(title(page)).toHaveText("Min profil");
}
async function turnOn(page: Page) {
  await isOn(page, false);
  await toggle(page).click();
  await isOn(page, true);
}

test("BR-18-B notiser är avstängda från början, och var och en slår på dem för sin mobil", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  const other = await createAccountInHouseholdOf(account);
  await openProfile(page, account);
  await turnOn(page);
  expect(await phonesOf(account)).toHaveLength(1);
  expect(await phonesOf(other)).toEqual([]);
  await page.reload();
  await isOn(page, true);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("notices-on.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect((await toggle(page).boundingBox())?.height).toBeGreaterThanOrEqual(44);

  await toggle(page).click();
  await isOn(page, false);
  expect(await phonesOf(account)).toEqual([]);
  expect(await isListening(page)).toBe(false);
});

test("BR-18-B nekar mobilen notiser säger appen hur man ändrar det", async ({ page }) => {
  await usePushService(page, "denied");
  await openProfile(page, await createAccountWithHousehold());
  await toggle(page).click();
  await expect(page.getByRole("alert")).toHaveText("Mobilen tillåter inte notiser från Veckokassen. Öppna mobilens inställningar, leta upp Veckokassen eller webbläsaren under Notiser och tillåt dem. Slå sedan på här igen.");
  await isOn(page, false);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("BR-18-B går notiser inte att använda i webbläsaren står det i stället för reglaget", async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, "PushManager"));
  await openProfile(page, await createAccountWithHousehold());
  await expect(page.getByText("Den här webbläsaren kan inte visa notiser. På iPhone går det när du har lagt till appen på hemskärmen och öppnar den därifrån.")).toBeVisible();
  await expect(toggle(page)).toHaveCount(0);
});

test("BR-18-B utan nät säger appen att det inte gick, och mobilen lyssnar inte", async ({ page, context }) => {
  await usePushService(page);
  await openProfile(page, await createAccountWithHousehold());
  await isOn(page, false);
  await context.setOffline(true);
  await toggle(page).click();
  await expect(page.getByRole("alert")).toHaveText("Notiserna gick inte att slå på. Kontrollera nätet och försök igen.");
  await isOn(page, false);
  expect(await isListening(page)).toBe(false);
});

test("BR-18-B den som loggar ut får inga fler notiser på mobilen", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  await openProfile(page, account);
  await turnOn(page);
  await press(page, "Logga ut");
  await expect(title(page)).toHaveText("Logga in");
  expect(await isListening(page)).toBe(false);
  expect(await phonesOf(account)).toEqual([]);
});

test("BR-18-B tar inloggningen slut av sig själv slutar mobilen också lyssna", async ({ page }) => {
  await usePushService(page);
  await openProfile(page, await createAccountWithHousehold());
  await turnOn(page);
  await page.evaluate(() => localStorage.removeItem("veckokassen-auth"));
  await page.reload();
  await expect(title(page)).toHaveText("Logga in");
  await expect.poll(() => isListening(page)).toBe(false);
});

test("BR-18-B stänger man av notiserna i mobilens inställningar är reglaget av", async ({ page }) => {
  await usePushService(page);
  await openProfile(page, await createAccountWithHousehold());
  await turnOn(page);
  await page.evaluate(() => localStorage.setItem("test-permission", "denied"));
  await page.reload();
  await isOn(page, false);
});

test("BR-18-B det går att logga ut även när webbläsaren inte svarar om notiser", async ({ page }) => {
  await page.addInitScript(() => (PushManager.prototype.getSubscription = () => Promise.reject(new Error("broken"))));
  await openProfile(page, await createAccountWithHousehold());
  await press(page, "Logga ut");
  await expect(title(page)).toHaveText("Logga in");
});

test("BR-18-B tas man bort ur hushållet är notiserna avstängda i nästa", async ({ page }) => {
  await usePushService(page);
  const owner = await createAccountWithHousehold();
  const account = await createAccountInHouseholdOf(owner);
  await openProfile(page, account);
  await turnOn(page);
  runSql(`delete from public.members where user_id = '${account.id}'`);
  expect(await phonesOf(account)).toEqual([]);
  const { code } = await (await callSupabase("/rest/v1/rpc/create_invite", { method: "POST" }, owner.token)).json();
  await acceptInvite(account, code);
  await chooseStartTab(account, "home");
  await page.goto("profil");
  await isOn(page, false);
});

/** As when the push service hands over a notice. */
async function deliver(page: Page, notice: object) {
  const session = await page.context().newCDPSession(page);
  const registrationId = new Promise<string>((resolve) => session.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => registrations[0] && resolve(registrations[0].registrationId)));
  await session.send("ServiceWorker.enable");
  await session.send("ServiceWorker.deliverPushMessage", { origin: new URL(page.url()).origin, registrationId: await registrationId, data: JSON.stringify(notice) });
}

/** The parts of the service worker that the test looks at. The test browser may not show notices, so shown has what it was asked to show. */
interface Worker {
  shown: string[];
  readonly registration: { showNotification: (title: string, options: { readonly body: string }) => Promise<void> };
}

test("BR-18-B notisen visar varor och butik, och ett tryck på den öppnar appen på Hem", async ({ page, context }) => {
  await signIn(page, await createAccountWithHousehold(), "familj");
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  const [worker] = context.serviceWorkers();
  if (!worker) throw new Error("the app has no service worker");
  await worker.evaluate(() => {
    const self = globalThis as unknown as Worker;
    self.shown = [];
    self.registration.showNotification = async (heading, { body }) => void self.shown.push(`${heading} | ${body}`);
  });
  await deliver(page, { title: "Nedsatt i era butiker", body: "ICA Exempel: kaffe" });
  const shown = () => worker.evaluate(() => (globalThis as unknown as Worker).shown);
  await expect.poll(shown).toEqual(["Nedsatt i era butiker | ICA Exempel: kaffe"]);
  await worker.evaluate(() => {
    const notification = { close: () => (globalThis as unknown as Worker).shown.pop() };
    dispatchEvent(Object.assign(new Event("notificationclick"), { notification, waitUntil: () => {} }));
  });
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  await expect(tabs(page).locator("[aria-current=page]")).toHaveText("Hem");
  expect(await shown()).toEqual([]);
});

test("BR-18-B från notisen öppnas Hem även för den som har valt Lista", async ({ page, context }) => {
  await openProfile(page, await createAccountWithHousehold());
  await press(page, "Lista");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("veckokassen-start-tab"))).toContain("list");
  const opened = await context.newPage();
  await opened.goto("?notis");
  await expect(title(opened)).toHaveText("Vad vill ni äta i veckan?");
  // Long enough for the household to be loaded, which is when the start tab opens.
  await openTab(opened, "Recept");
  await openTab(opened, "Hem");
  await expect(title(opened)).toHaveText("Vad vill ni äta i veckan?");
});
