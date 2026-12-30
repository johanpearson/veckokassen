import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type StoreProduct, suggestedProduct } from "@veckokassen/domain";
import { askPrimat } from "../../../supabase/functions/fraga-primat/ask-primat";
import { databaseFor as jobDatabaseFor } from "../../../supabase/functions/hamta-priser/database";
import { fetchPrices } from "../../../supabase/functions/hamta-priser/fetch-prices";
import { databaseFor } from "../../../supabase/functions/_shared/primat-database";
import { type Account, callSupabase, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn } from "./accounts";
import { goTo, title } from "./open-list";
import { showWholePage } from "./whole-page";

/** Made up. */
const nearby = [
  { chain: "ica", storeId: "1", name: "ICA Exempel", isWhole: true, km: 0.62 },
  { chain: "ica", storeId: "2", name: "ICA Andra Exemplet", isWhole: true, km: 1.4 },
  { chain: "citygross", storeId: "3", name: "City Gross Exempel", isWhole: true, km: 7 },
  { chain: "lidl", storeId: "4", name: "Lidl Exempel", isWhole: false, km: 2 },
  { chain: "coop", storeId: "5", name: "Coop Exempel", isWhole: false, km: 3 },
];
const hit = (id: string, gtin: string | null, name: string, amount = 500): StoreProduct => ({ id, gtin, name, brand: "Exempel", amount, unit: "g", isForSale: true });

/** The tests never call Primat, so the browser gets the function's answers from here, the last one again and again. Returns the questions. */
async function answerWith(page: Page, ...answers: (object | (() => Promise<object>))[]) {
  const asked: unknown[] = [];
  await page.route("**/functions/v1/fraga-primat", async (route) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers });
    asked.push(route.request().postDataJSON());
    const answer = answers[asked.length - 1] ?? answers.at(-1) ?? {};
    await route.fulfill({ json: typeof answer === "function" ? await answer() : answer, headers });
  });
  return asked;
}
const rpc = async ({ token }: Account, name: string, body: object) => expect((await callSupabase(`/rest/v1/rpc/${name}`, { method: "POST", body: JSON.stringify(body) }, token)).ok).toBe(true);
async function chooseStores({ token }: Account, ...storeIds: string[]) {
  const rows = nearby.filter(({ storeId }) => storeIds.includes(storeId)).map(({ chain, storeId, name, isWhole }) => ({ chain, store_id: storeId, name, is_whole: isWhole }));
  expect((await callSupabase("/rest/v1/stores", { method: "POST", body: JSON.stringify(rows) }, token)).ok).toBe(true);
}
const searchOf = (ware: string, storeId: string, hits: readonly StoreProduct[]) => ({ ware, chain: nearby.find((store) => store.storeId === storeId)?.chain, store_id: storeId, hits });
/** As before the app linked anything by itself. */
const saveSearch = (account: Account, ...search: Parameters<typeof searchOf>) => rpc(account, "save_ware_search", searchOf(...search));

const box = (page: Page, name: string | RegExp) => page.getByRole("checkbox", { name });
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const ware = (page: Page, name: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });
const tab = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name} \\d+$`) });
const expectAccessible = async (page: Page) => {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.setViewportSize({ width: 390, height: 844 });
};
const expectAttribution = (page: Page) => expect(page.getByRole("link", { name: "Prisdata från primat.nu" })).toHaveAttribute("href", "https://primat.nu");
async function openStores(page: Page, account: Account) {
  await signIn(page, account);
  await openTab(page, "Hushåll");
  await goTo(page, "Våra butiker");
  await expect(title(page)).toHaveText("Våra butiker");
}
const openWares = async (page: Page, account: Account) => {
  await openStores(page, account);
  await goTo(page, "Koppla varorna");
};
async function link(page: Page, name: string, store: string, choice: string) {
  await press(page, `Ändra: ${name}`);
  await page.getByLabel(store).selectOption(choice);
  await press(page, "Spara");
}
/** The change shows before it is saved. */
async function tick(page: Page, name: string | RegExp) {
  const saved = page.waitForResponse((response) => response.url().includes("/rest/v1/stores") && response.request().method() === "POST");
  await box(page, name).click();
  expect((await saved).ok()).toBe(true);
}

test("BR-6 bara en medlem i ett hushåll når funktionen, och utan nyckel görs inget anrop", async () => {
  const ask = async (token?: string) => callSupabase("/functions/v1/fraga-primat", { method: "POST", body: JSON.stringify({ place: "Exempelstad" }) }, token);
  expect((await ask()).status).toBe(401);
  expect((await ask((await createAccount()).token)).status).toBe(403);
  // The local Supabase has no key.
  expect(await (await ask((await createAccountWithHousehold()).token)).json()).toEqual({ problem: "noKey" });
});

test("BR-6-D butiker på orten väljs, även två från samma kedja, och valen gäller hela hushållet", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const asked = await answerWith(page, { stores: nearby });
  await openStores(page, account);
  await page.getByLabel("Ort eller postnummer").fill("Exempelstad");
  await press(page, "Hitta butiker");
  await expect(page.getByText("5 butiker hittades.")).toBeVisible();
  expect(asked).toEqual([{ place: "Exempelstad" }]);
  await expect(page.getByRole("link", { name: "Koppla varorna" })).toHaveCount(0);
  await expect(page.getByText("Kryssa i en butik först.")).toBeVisible();
  const topOfStores = async () => (await page.getByRole("list", { name: "Butiker" }).boundingBox())?.y;
  const before = await topOfStores();
  await tick(page, /^Coop/);
  await expect(page.getByRole("link", { name: "Koppla varorna" })).toContainText("Inget att granska just nu.");
  // Or the next press would be on another store.
  expect(await topOfStores()).toBe(before);
  await tick(page, /^Coop/);
  for (const name of [/^ICA Exempel/, /^ICA Andra Exemplet/, /^City Gross/, /^Lidl/, /^Coop/]) await tick(page, name);
  await tick(page, "Vi har medlemskort i ICA Exempel");
  await tick(page, /^Coop/);
  await expect(page.getByRole("list", { name: "Butiker" })).toContainText("ICA, 0,6 km, hela sortimentet");
  await expect(page.getByRole("list", { name: "Butiker" })).toContainText("Lidl, 2 km, mest erbjudanden");
  await expectAttribution(page);
  await expectAccessible(page);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("stores.png");

  const other = await browser.newPage();
  await openStores(other, await createAccountInHouseholdOf(account));
  for (const name of [/^ICA Exempel/, /^ICA Andra Exemplet/, /^City Gross/, /^Lidl/]) await expect(box(other, name)).toBeChecked();
  await expect(box(other, /^Coop/)).not.toBeChecked();
  await expect(box(other, "Vi har medlemskort i ICA Exempel")).toBeChecked();
  await expect(box(other, "Vi har medlemskort i Lidl Exempel")).not.toBeChecked();
  await tick(other, "Vi har medlemskort i ICA Exempel");
  // This phone has not heard about it, and changes something else in the same store.
  await tick(page, /^ICA Exempel/);
  await page.reload();
  await tick(page, /^ICA Exempel/);
  await expect(box(page, "Vi har medlemskort i ICA Exempel")).not.toBeChecked();
});

test("BR-6 en felstavad ort går att rätta, och ett val som inte sparas tas tillbaka", async ({ page }) => {
  await answerWith(page, { problem: "unknownPlace" }, { stores: nearby });
  await openStores(page, await createAccountWithHousehold());
  await page.getByLabel("Ort eller postnummer").fill("Exempelstd");
  await press(page, "Hitta butiker");
  await expect(page.getByText("Vi hittar inte orten.")).toBeVisible();
  await page.getByLabel("Ort eller postnummer").fill("Exempelstad");
  await press(page, "Hitta butiker");
  await page.route("**/rest/v1/stores*", (route) => route.abort());
  await box(page, /^Lidl/).click();
  await expect(page.getByText("Valet sparades inte.")).toBeVisible();
  await expect(box(page, /^Lidl/)).not.toBeChecked();
});

test("BR-6 ett tryck godkänner en vara i alla butiker, och osäkra träffar är inte kopplade", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseStores(account, "1", "3", "4");
  await saveSearch(account, "smör", "1", [hit("a", "0123", "Smör Normalsaltat"), hit("b", "0999", "Smör Osaltat")]);
  await saveSearch(account, "smör", "3", [hit("c", "0123", "Normalsaltat 82%")]);
  await saveSearch(account, "smör", "4", [hit("d", null, "Smörgåsmargarin")]);
  await saveSearch(account, "gurka", "1", [hit("e", null, "Gurkmix")]);
  await openWares(page, account);
  await expect(page.getByText("4 av 504 sökningar är klara.")).toBeVisible();
  await expect(tab(page, "Att granska")).toHaveText("Att granska 1");
  await expect(ware(page, "smör")).toContainText("Smör Normalsaltat, Exempel, 500 g");
  await expect(ware(page, "smör")).toContainText("Normalsaltat 82%, Exempel, 500 g");
  await expect(ware(page, "smör")).toContainText("Inte kopplad, 1 träff");
  await expectAttribution(page);
  await expectAccessible(page);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("wares.png");

  await press(page, "Rätt: smör");
  await expect(page.getByText("Inget att granska just nu.")).toBeVisible();
  await tab(page, "Ej kopplade").click();
  await expect(tab(page, "Ej kopplade")).toHaveText("Ej kopplade 2");
  await press(page, "Ändra: smör");
  await expect(page.getByRole("heading", { name: "smör" })).toBeFocused();
  await press(page, "Avbryt");
  await expect(page.getByRole("heading", { name: "smör" })).toBeFocused();
  await press(page, "Ändra: smör");
  await expect(page.getByLabel("ICA Exempel")).toHaveValue("0");
  await page.getByLabel("Lidl Exempel").selectOption("Finns inte i butiken");
  await expectAccessible(page);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("ware-form.png");
  await press(page, "Spara");
  await expect(tab(page, "Klara")).toHaveText("Klara 1");
  await page.reload();
  await tab(page, "Klara").click();
  await expect(ware(page, "smör")).toContainText("Lidl ExempelFinns inte");
  // It can still be changed.
  await link(page, "smör", "ICA Exempel", "Smör Osaltat, Exempel, 500 g");
  await expect(ware(page, "smör")).toContainText("Smör Osaltat");
});

test("BR-6 Koppla varorna ligger överst i Våra butiker och säger hur många varor som finns att granska", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseStores(account, "1", "3");
  await saveSearch(account, "smör", "1", [hit("a", null, "Smör")]);
  await saveSearch(account, "gurka", "3", [hit("b", null, "Gurka")]);
  await openStores(page, account);
  const toWares = page.getByRole("link", { name: "Koppla varorna" });
  await expect(toWares).toHaveCount(1);
  await expect(toWares).toContainText("2 varor att granska");
  expect((await toWares.boundingBox())?.y).toBeLessThan((await page.getByLabel("Ort eller postnummer").boundingBox())?.y ?? 0);
  // Only the chosen stores count.
  await tick(page, /^City Gross/);
  await expect(toWares).toContainText("1 vara att granska");
  await toWares.click();
  await expect(tab(page, "Att granska")).toHaveText("Att granska 1");
  await press(page, "Rätt: smör");
  await expect(page.getByText("Inget att granska just nu.")).toBeVisible();
  await goTo(page, "Våra butiker");
  await expect(toWares).toContainText("Inget att granska just nu.");
});

test("BR-6 antalet att granska räknas om innan det visas, när appen öppnas igen, och utan nät flyttar kortet inget", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseStores(account, "1");
  await saveSearch(account, "smör", "1", [hit("a", null, "Smör")]);
  await openStores(page, account);
  const card = page.getByRole("main").locator(".surface-milk").first();
  await expect(card).toContainText("1 vara att granska");
  await tick(page, /^ICA Exempel/);
  await expect(card).toContainText("Kryssa i en butik först.");
  const height = (await card.boundingBox())?.height;

  const wares = (url: URL) => url.pathname.endsWith("/rest/v1/stores") && url.search.includes("store_wares");
  const { promise: isAllowed, resolve: allow } = Promise.withResolvers<void>();
  await page.route(wares, async (route) => {
    await isAllowed;
    await route.continue();
  });
  await tick(page, /^ICA Exempel/);
  await expect(card).toContainText("Hämtar varorna.");
  allow();
  await expect(card).toContainText("1 vara att granska");
  await page.unroute(wares);

  // The search goes on by itself.
  await rpc(account, "save_ware_search", searchOf("gurka", "1", [hit("b", null, "Gurka")]));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(card).toContainText("2 varor att granska");

  await page.route(wares, (route) => route.abort());
  await page.setViewportSize({ width: 360, height: 740 });
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(card).toContainText("Antalet gick inte att hämta.", { timeout: 20_000 });
  expect((await card.boundingBox())?.height).toBe(height);
});

test("BR-6-F säkra träffar är redan kopplade av appen i butiker med hela sortimentet, och de går att ändra", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseStores(account, "1", "3", "4");
  const found = [["smör", "1", "Smör Normalsaltat"], ["smör", "3", "Smör Extrasaltat"], ["gurka", "1", "Gurka Klass 1"], ["gurka", "4", "Gurka"]] as const;
  for (const [name, storeId, product] of found) {
    const hits = [hit("a", null, product)];
    await rpc(account, "save_ware_search", { ...searchOf(name, storeId, hits), certain: suggestedProduct(name, hits) });
  }
  await openWares(page, account);
  // Lidl has mostly offers, so there the household still approves.
  await expect(tab(page, "Att granska")).toHaveText("Att granska 1");
  await expect(ware(page, "gurka").getByText("Kopplad av appen")).toHaveCount(1);
  await tab(page, "Klara").click();
  await expect(tab(page, "Klara")).toHaveText("Klara 1");
  await expect(ware(page, "smör").getByText("Kopplad av appen")).toHaveCount(2);
  await expectAccessible(page);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("automatic-wares.png");

  await link(page, "smör", "ICA Exempel", "Finns inte i butiken");
  await expect(ware(page, "smör")).toContainText("ICA ExempelFinns inte");
  await page.reload();
  await tab(page, "Klara").click();
  await expect(ware(page, "smör")).toContainText("ICA ExempelFinns inte");
  // Nobody has answered for the other store.
  await expect(ware(page, "smör").getByText("Kopplad av appen")).toHaveCount(1);
});

test("BR-6-D kortet finns kvar när en urkryssad butik söks igen från en annan ort", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseStores(account, "1");
  await answerWith(page, { stores: [] }, { stores: nearby });
  await openStores(page, account);
  await tick(page, "Vi har medlemskort i ICA Exempel");
  await tick(page, /^ICA Exempel/);
  for (const text of ["Vi hittar ingen", "5 butiker hittades."]) {
    await press(page, "Hitta butiker");
    await expect(page.getByText(text)).toBeVisible();
  }
  await tick(page, /^ICA Exempel/);
  await expect(box(page, "Vi har medlemskort i ICA Exempel")).toBeChecked();
});

test("BR-6 går det inte att spara säger appen det, och varan ligger kvar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseStores(account, "1");
  await saveSearch(account, "smör", "1", [hit("a", null, "Smör")]);
  await openWares(page, account);
  await page.route("**/rest/v1/store_wares*", (route) => route.abort());
  await press(page, "Rätt: smör");
  await expect(page.getByRole("alert")).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
  await expect(tab(page, "Att granska")).toHaveText("Att granska 1");
});

test("BR-6 sökningen fortsätter tills dagens rader är slut, och tar vid där den slutade", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseStores(account, "1");
  const find = (name: string, left: number, more = {}) => async () => {
    await saveSearch(account, name, "1", [hit(name, null, name)]);
    return { left, ...more };
  };
  const asked = await answerWith(page, find("smör", 167), find("mjölk", 166, { problem: "usedUp" }), find("ost", 165, { problem: "refused" }));
  await openWares(page, account);
  await expect(page.getByText("Sökningen fortsätter av sig själv varje natt tills allt är sökt.")).toBeVisible();
  await press(page, "Sök varor");
  await expect(page.getByText("Dagens sökningar är slut. Sökningen fortsätter av sig själv en annan kväll.")).toBeVisible();
  expect(asked).toEqual([{ wares: true }, { wares: true }]);
  await expect(tab(page, "Att granska")).toHaveText("Att granska 2");
  await press(page, "Fortsätt söka");
  await expect(page.getByText("Primat har sagt nej till våra frågor, så vi frågar inte mer.")).toBeVisible();
  expect(asked).toHaveLength(3);
});

test("BR-6 funktionen sparar det som Primat svarar i hushållets lista, och ett nekande stoppar nästa sökning", async () => {
  const account = await createAccountWithHousehold();
  await chooseStores(account, "1", "3");
  runSql("update private.primat set rows = 0, busy_until = null, refused_status = null, prices_on = (now() at time zone 'utc')::date");
  const { VITE_SUPABASE_URL: supabaseUrl, VITE_SUPABASE_KEY: apikey = "" } = process.env;
  let calls = 0;
  const product = { product_id: "7", gtin: "0123", name: "Auberginer Eko", brand: null, amount: 1, unit: "kg", available: true, prices: { effective: 15 } };
  const ask = async () => {
    const request = new Request("https://projekt.example", { method: "POST", body: '{"wares":true}', headers: { apikey, authorization: `Bearer ${account.token}` } });
    const answer = await askPrimat(request, {
      accessOf: async () => "member",
      databaseFor: (caller) => databaseFor(caller, supabaseUrl),
      key: "hemlig-nyckel",
      fetch: async () => ((calls += 1) === 12 ? new Response(null, { status: 403 }) : Response.json({ data: [product] })),
      pause: async () => {},
    });
    return answer.json();
  };
  try {
    expect(await ask()).toEqual({ left: 326 });
    expect(await ask()).toEqual({ left: 325, problem: "refused" });
    expect(await ask()).toEqual({ left: 325, problem: "refused" });
    expect(calls).toBe(12);
    const saved = await (await callSupabase("/rest/v1/store_wares?select=ware,hits,is_reviewed,product&ware=eq.auberginer&limit=1", {}, account.token)).json();
    const found = { id: "7", gtin: "0123", name: "Auberginer Eko", brand: null, amount: 1, unit: "kg", category: null, isForSale: true };
    // Certain, so the app has linked it by itself.
    expect(saved).toEqual([{ ware: "auberginer", hits: [found], is_reviewed: false, product: found }]);
  } finally {
    runSql("update private.primat set rows = 0, busy_until = null, refused_status = null");
  }
});

test("BR-6-B jobbet sparar priserna i hushållets butik, och appen visar när de hämtades", async ({ page }) => {
  const account = await createAccountWithHousehold();
  // No other test has this store, since the job fetches for all households.
  const store = { chain: "ica", store_id: randomUUID() };
  const butter = hit("7", "0123", "Smör Normalsaltat");
  expect((await callSupabase("/rest/v1/stores", { method: "POST", body: JSON.stringify({ ...store, name: "ICA Exempel", is_whole: true }) }, account.token)).ok).toBe(true);
  await rpc(account, "save_ware_search", { ware: "smör", ...store, hits: [butter] });
  await openStores(page, account);
  await expect(page.getByText("Inga priser hämtade än")).toBeVisible();
  await goTo(page, "Koppla varorna");
  await press(page, "Rätt: smör");
  await expect(tab(page, "Klara")).toHaveText("Klara 1");

  const { VITE_SUPABASE_URL: supabaseUrl, SUPABASE_SECRET_KEY: apikey = "" } = process.env;
  const database = jobDatabaseFor(new Request("https://projekt.example", { headers: { apikey } }), supabaseUrl);
  const facts = { brand: null, category: "Mejeri > Smör", amount: 500, unit: "g" };
  const answer = await fetchPrices({
    isOnlyWaiting: false,
    key: "hemlig-nyckel",
    fetch: async ({ method }) =>
      Response.json(
        method === "POST"
          ? { data: [{ results: [{ ...facts, product_id: "7", gtin: "0123", name: "Smör Normalsaltat", prices: { regular: 55, effective: 55 } }] }] }
          : { data: [{ ...facts, product_id: "8", gtin: "0999", name: "Smör Osaltat", price: 60, effective_price: 40, offer_price: 40, offer_normal_price: 60, offer_label: "Veckans vara", offer_valid_until: "2099-12-27T00:00:00Z" }] },
      ),
    pause: async () => {},
    database: {
      ...database,
      claim: async () => ({ status: "free", rows: 1900 }),
      release: async () => {},
      storesToPrice: async () => (await database.storesToPrice()).filter(({ store_id }) => store_id === store.store_id),
    },
  });
  expect(await answer.json()).toEqual({ saved: 1, failed: 0, waiting: 0, rows: 2 });
  const prices = await callSupabase(`/rest/v1/store_prices?select=name,price,offer_price,normal_price,offer_label,offer_ends_on,wares&store_id=eq.${store.store_id}&order=product_id`, {}, account.token);
  expect(await prices.json()).toEqual([
    { name: "Smör Normalsaltat", price: 55, offer_price: null, normal_price: null, offer_label: null, offer_ends_on: null, wares: [] },
    { name: "Smör Osaltat", price: 60, offer_price: 40, normal_price: 60, offer_label: "Veckans vara", offer_ends_on: "2099-12-27", wares: ["smör"] },
  ]);

  runSql(`update public.stores set prices_fetched_at = '2026-12-28 10:41Z' where store_id = '${store.store_id}'`);
  await page.goto("");
  await openTab(page, "Hushåll");
  await goTo(page, "Våra butiker");
  await expect(page.getByText("Priser hämtade 28 december")).toBeVisible();
  await expectAccessible(page);
});
