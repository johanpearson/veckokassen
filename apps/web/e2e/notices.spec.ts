import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { acceptInvite, callSupabase, chooseStartTab, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn, tabs } from "./accounts";
import { noticesOn } from "./delivered-notices";
import { title } from "./open-list";
import { openProfile } from "./open-profile";
import { isListening, usePushService } from "./push-service";
import { showWholePage } from "./whole-page";
import { expectToWorkOnPhones } from "./works-on-phones";

const toggle = (page: Page) => page.getByRole("switch", { name: "Notiser om nedsatta varor" });
const isOn = (page: Page, on: boolean) => expect(toggle(page)).toHaveAttribute("aria-checked", String(on));
const startAgain = (page: Page) => page.getByRole("button", { name: "Slå på igen" });
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const phonesOf = async ({ token }: { token: string }): Promise<{ endpoint: string }[]> => (await callSupabase("/rest/v1/phones?select=endpoint", {}, token)).json();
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
  await expect(page.getByRole("alert")).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
  await isOn(page, false);
  expect(await isListening(page)).toBe(false);
});

test("BR-18-B, BR-18-E den som loggar ut får inga fler notiser på mobilen förrän hen loggar in igen", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  await openProfile(page, account);
  await turnOn(page);
  await press(page, "Logga ut");
  await expect(title(page)).toHaveText("Logga in");
  expect(await isListening(page)).toBe(false);
  expect(await phonesOf(account)).toEqual([]);
  // BR-18-E: the choices belong to the person.
  await openProfile(page, account);
  await isOn(page, true);
  await expect.poll(async () => (await phonesOf(account)).length).toBe(1);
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

for (const [how, lose] of [
  ["mobilen har tappat sin adress", (page: Page) => page.evaluate(() => localStorage.removeItem("test-subscription"))],
  ["jobbet har tagit bort mobilen", async (_page: Page, { id }: { id: string }) => runSql(`delete from public.phones where member_id = (select id from public.members where user_id = '${id}')`)],
] as const) {
  test(`BR-18-E när ${how} slår appen på notiserna igen av sig själv`, async ({ page }) => {
    await usePushService(page);
    const account = await createAccountWithHousehold();
    await openProfile(page, account);
    await turnOn(page);
    const [before] = await phonesOf(account);
    await lose(page, account);
    // Not in Min profil, since nobody should have to look there.
    await page.goto("./");
    await expect.poll(async () => (await phonesOf(account)).some(({ endpoint }) => endpoint !== before?.endpoint)).toBe(true);
    expect(await isListening(page)).toBe(true);
    await openTab(page, "Hem");
    await page.goto("profil");
    await isOn(page, true);
    await expect(startAgain(page)).toHaveCount(0);
  });
}

test("BR-18-E en app som har legat öppen länge slår på notiserna igen när man kommer tillbaka till den", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  await openProfile(page, account);
  await turnOn(page);
  await page.evaluate(() => localStorage.removeItem("test-subscription"));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => isListening(page)).toBe(true);
});

test("BR-18-E tillåter mobilen inte längre notiser är valet kvar, och ett tryck slår på dem igen", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  await openProfile(page, account);
  await turnOn(page);
  await page.evaluate(() => {
    localStorage.setItem("test-permission", "default");
    localStorage.removeItem("test-subscription");
  });
  await page.reload();
  await isOn(page, true);
  await expect(page.getByText("Den här mobilen tar inte emot notiser just nu.")).toBeVisible();
  await expectToWorkOnPhones(page);
  await startAgain(page).click();
  await expect(startAgain(page)).toHaveCount(0);
  await isOn(page, true);
  expect(await isListening(page)).toBe(true);
});

test("BR-18-E tillåter man notiser igen i mobilens inställningar försvinner raden när man kommer tillbaka", async ({ page }) => {
  await usePushService(page);
  await openProfile(page, await createAccountWithHousehold());
  await turnOn(page);
  await page.evaluate(() => localStorage.setItem("test-permission", "denied"));
  await page.reload();
  await expect(startAgain(page)).toBeVisible();
  await page.evaluate(() => {
    localStorage.setItem("test-permission", "granted");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(startAgain(page)).toHaveCount(0);
});

test("BR-18-E öppnas appen utan nät slår den på notiserna igen när nätet är tillbaka", async ({ page, context }) => {
  await usePushService(page);
  await openProfile(page, await createAccountWithHousehold());
  await turnOn(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    localStorage.removeItem("test-subscription");
  });
  await context.setOffline(true);
  await page.goto("./");
  await expect(tabs(page)).toBeVisible();
  await context.setOffline(false);
  await expect.poll(() => isListening(page)).toBe(true);
});

test("BR-18-E den som har slagit av notiserna får inte på dem igen av sig själv", async ({ page }) => {
  await usePushService(page);
  const account = await createAccountWithHousehold();
  await openProfile(page, account);
  await turnOn(page);
  await toggle(page).click();
  await isOn(page, false);
  await page.reload();
  await isOn(page, false);
  expect(await isListening(page)).toBe(false);
  expect(await phonesOf(account)).toEqual([]);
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

test("BR-18-B notisen visar varor och butik, och ett tryck på den öppnar appen på Hem", async ({ page, context }) => {
  await signIn(page, await createAccountWithHousehold(), "familj");
  const { deliver, shown, press: pressNotice } = await noticesOn(page, context);
  await deliver({ title: "Nedsatt i era butiker", body: "ICA Exempel: kaffe" });
  await expect.poll(shown).toEqual(["Nedsatt i era butiker | ICA Exempel: kaffe"]);
  await pressNotice();
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  await expect(tabs(page).locator("[aria-current=page]")).toHaveText("Hem");
  expect(await shown()).toEqual([]);
});

test("BR-18-B från notisen öppnas Hem även för den som har valt Lista", async ({ page, context }) => {
  await openProfile(page, await createAccountWithHousehold());
  await page.getByRole("radio", { name: "Lista" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("veckokassen-start-tab"))).toContain("list");
  const opened = await context.newPage();
  await opened.goto("?notis");
  await expect(title(opened)).toHaveText("Vad vill ni äta i veckan?");
  // Long enough for the household to be loaded, which is when the start tab opens.
  await openTab(opened, "Recept");
  await openTab(opened, "Hem");
  await expect(title(opened)).toHaveText("Vad vill ni äta i veckan?");
});
