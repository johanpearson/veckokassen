import { expect, type Page, test } from "@playwright/test";
import { type StoreProduct, suggestedProduct } from "@veckokassen/domain";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, runSql, signIn } from "./accounts";
import { addStore, type Campaign } from "./add-store";
import { call, chooseRecipe } from "./choose-recipe";
import { openMenu, sheet } from "./list-sheets";
import { goTo, monday, title } from "./open-list";
import { showWholePage } from "./whole-page";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

/** Made up, as everything here. */
type Named = Pick<StoreProduct, "name" | "brand">;
const product = ({ name, brand }: Named): StoreProduct => ({ id: name, gtin: null, name, brand, amount: 450, unit: "g", isForSale: true });
const offer = ({ name, brand }: Named, offerPrice: number, more: Campaign["more"] = {}): Campaign => ({ ware: name, size: [450, "g"], price: 69, more: { brand: brand ?? "", offerPrice, normalPrice: 69, wares: [], shelfWares: ["kaffe"], ...more } });
/** As the search does. In a store that has everything, the app links what is certain. */
const saveSearch = (account: Account, ware: string, store: { chain: string; store_id: string }, hits: readonly StoreProduct[]) => call(account, "rpc/save_ware_search", { ware, ...store, hits, certain: suggestedProduct(ware, hits) });
const watch = (account: Account, ...wares: string[]) => call(account, "watched_wares", wares.map((ware) => ({ ware })));
const row = (page: Page, name: string) => page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const latest = (page: Page, text: string) => expect(page.locator(".toast")).toContainText(text);
async function openWatched(page: Page, account: Account) {
  await signIn(page, account, "familj");
  await goTo(page, "Köper ofta");
  await expect(title(page)).toHaveText("Köper ofta");
}
/** The tests never call Primat. */
async function answerSearch(page: Page, search: () => Promise<object>) {
  await page.route("**/functions/v1/fraga-primat", async (route) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ headers });
    await route.fulfill({ json: await search(), headers });
  });
}

async function householdWithCoffee() {
  const account = await createAccountWithHousehold();
  const ica = { chain: "ica", store_id: await addStore(account, { chain: "ica", name: "ICA Exempel" }, [offer({ name: "Mellanrost", brand: "Exempelrost" }, 49), offer({ name: "Mörkrost", brand: "Annat märke" }, 45), offer({ name: "Lyxrost", brand: "Kortmärke" }, 20, { offerLabel: "Medlemspris" })]) };
  await watch(account, "kaffe", "blöjor", "tvättmedel");
  await saveSearch(account, "kaffe", ica, [product({ name: "Kaffe Mellanrost", brand: "Exempelrost" }), product({ name: "Kaffe Mörkrost", brand: "Annat märke" })]);
  await saveSearch(account, "blöjor", ica, [product({ name: "Blöjor Strl 4", brand: "Exempelblöjan" })]);
  await saveSearch(account, "tvättmedel", ica, [product({ name: "Tvättmedel Color", brand: "Exempeltvätt" })]);
  return { account, ica };
}

test("BR-18-C en vara som saknas i prislistan bevakas, söks i butiken och kopplas, och hela hushållet ser den", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  const lidl = { chain: "lidl", store_id: await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, []) };
  let isUsedUp = true;
  await answerSearch(page, async () => {
    if (isUsedUp) return { left: 1, problem: "usedUp" };
    // The first is not certain, so the household has to choose.
    await call(account, "rpc/save_ware_search", { ware: "blöjor", ...lidl, hits: [product({ name: "Blöjbyxor", brand: "Exempelblöjan" }), product({ name: "Babyblöja 4", brand: "Annat märke" })] });
    return { left: 0 };
  });
  await openWatched(page, account);
  await expect(page.getByText("Ni bevakar inget än.")).toBeVisible();
  await page.getByLabel("Vara att bevaka").fill("2 Blöjor");
  await press(page, "Bevaka");
  await latest(page, "Blöjor bevakas");
  await expect(row(page, "blöjor")).toContainText("Alla märken");
  await expect(row(page, "blöjor")).toContainText("Inte sökt i alla era butiker än");
  await expect(page.getByText("Dagens sökningar är slut.")).toBeVisible();
  isUsedUp = false;
  await press(page, "Sök i butikerna");
  await expect(row(page, "blöjor")).toContainText("Välj rätt vara i butiken");
  await expect(page.getByRole("button", { name: "Sök i butikerna" })).toHaveCount(0);

  await press(page, "Ändra blöjor");
  await press(page, "Ändra: blöjor");
  await sheet(page).getByLabel("Lidl Exempel").selectOption("Babyblöja 4, Annat märke, 450 g");
  await press(page, "Spara");
  await expect(sheet(page)).toContainText("Babyblöja 4");
  await sheet(page).getByLabel("Märke").selectOption("Bara Annat märke");
  await press(page, "Stäng");
  await expect(row(page, "blöjor")).toContainText("Bara Annat märke");
  await expect(row(page, "blöjor")).toContainText("Ingen kampanj just nu");

  const other = await browser.newPage();
  await openWatched(other, await createAccountInHouseholdOf(account));
  await expect(row(other, "blöjor")).toContainText("Bara Annat märke");
});

test("BR-18-A, BR-18-C en nedsatt vara syns på Hem med butik och pris, och Köper ofta ser ut som senast godkända skärmbild", async ({ page }) => {
  const { account, ica } = await householdWithCoffee();
  await signIn(page, account, "");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  // All brands count, but not a price that takes a card.
  const onOffer = page.getByRole("region", { name: "Nedsatt på ICA Exempel" });
  await expect(onOffer.getByRole("link")).toHaveText(["Kaffe Mörkrost, Annat märke, 450 g 45 kr"]);
  await expect(page.getByRole("link", { name: "Prisdata från primat.nu" })).toHaveCount(1);
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis"]);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Resten av veckan" })).toBeVisible();
  await expect(onOffer).toBeVisible();
  await showWholePage(page);
  await expect(page).toHaveScreenshot("home-offers.png");
  await expectToWorkOnPhones(page);
  await page.setViewportSize({ width: 390, height: 844 });

  await onOffer.getByRole("link").click();
  await expect(title(page)).toHaveText("Köper ofta");
  await expect(row(page, "kaffe")).toContainText("Extrapris på ICA Exempel, 45 kr");
  await expect(row(page, "blöjor")).toContainText("Ingen kampanj just nu");
  await expect(page).toHaveScreenshot("watched.png");
  await expectToWorkOnPhones(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await press(page, "Ändra kaffe");
  await expect(page).toHaveScreenshot("watched-sheet.png");
  await expectToWorkOnPhones(page);
  await sheet(page).getByLabel("Märke").selectOption("Bara Exempelrost");
  await press(page, "Stäng");
  await expect(row(page, "kaffe")).toContainText("Extrapris på ICA Exempel, 49 kr");

  expect((await callSupabase(`/rest/v1/stores?store_id=eq.${ica.store_id}`, { method: "PATCH", body: '{"has_card":true}' }, account.token)).ok).toBe(true);
  await sheetChoice(page, "Alla märken");
  await expect(row(page, "kaffe")).toContainText("Extrapris på ICA Exempel, 20 kr. Kräver kort.");
  await openTab(page, "Hem");
  await expect(onOffer.getByRole("link")).toHaveText(["Kaffe Lyxrost, Kortmärke, 450 g. Kräver kort. 20 kr"]);
});

const topOf = (box: Element) => box.getBoundingClientRect().top;
const bottomOf = (box: Element) => box.getBoundingClientRect().bottom;
test("BR-18-A raderna med nedsatta varor har en pil, och det är lika långt ovanför varje butik", async ({ page }) => {
  const account = await createAccountWithHousehold();
  for (const store of [{ chain: "ica", name: "ICA Exempel" }, { chain: "lidl", name: "Lidl Exempel" }]) await addStore(account, store, [offer({ name: "Mörkrost", brand: "Annat märke" }, 45)]);
  await watch(account, "kaffe");
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis"]);
  await signIn(page, account, "");
  const stores = page.getByRole("region", { name: /^Nedsatt/ });
  await expect(stores).toHaveCount(2);
  await expect(stores.getByRole("link").locator("svg")).toHaveCount(2);
  const headings = stores.getByRole("heading");
  const above = async (heading: number, card: string) => Math.round((await headings.nth(heading).evaluate(topOf)) - (await page.locator(card).first().evaluate(bottomOf)));
  await expect.poll(() => above(0, ".carousel-row > li")).toBe(24);
  await expect.poll(() => above(1, ".watched-offers")).toBe(24);
});

async function sheetChoice(page: Page, brand: string) {
  await press(page, "Ändra kaffe");
  await sheet(page).getByLabel("Märke").selectOption(brand);
  await press(page, "Stäng");
}

test("BR-18-A en kampanj som har gått ut visas inte, och utan nät visas ingen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await addStore(account, { chain: "ica", name: "ICA Exempel" }, [offer({ name: "Mellanrost", brand: "Exempelrost" }, 49, { offerEndsOn: "2026-01-01" }), offer({ name: "Mörkrost", brand: "Annat märke" }, 55, { offerEndsOn: "2099-01-01" })]);
  await watch(account, "kaffe");
  await signIn(page, account, "");
  const links = page.getByRole("region", { name: /^Nedsatt/ }).getByRole("link");
  await expect(links).toHaveText(["Kaffe Mörkrost, Annat märke, 450 g 55 kr"]);
  await page.context().setOffline(true);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(links).toHaveCount(0);
});

test("BR-18-A, BR-18-C en vara bevakas från listans meny, läggs på listan med ett tryck och går att sluta bevaka", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis"]);
  await signIn(page, account, "vecka-2020-W53/inkopslista");
  await (await openMenu(page, "potatis")).getByRole("button", { name: "Bevaka priset Läggs under Köper ofta" }).click();
  await latest(page, "Ni får se på Hem när potatis är nedsatt");
  await expect(page.getByRole("button", { name: /^Mer om potatis/ })).toBeFocused();
  // Again changes nothing.
  await (await openMenu(page, "potatis")).getByRole("button", { name: /^Bevaka priset/ }).click();
  await watch(account, "kaffe");
  await openTab(page, "Hushåll");
  await goTo(page, "Köper ofta");
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("Välj era butiker först")).toBeVisible();
  await press(page, "Lägg på listan: kaffe");
  await latest(page, "Kaffe ligger på listan");

  await press(page, "Ändra potatis");
  await press(page, "Sluta bevaka");
  await latest(page, "Potatis bevakas inte längre");
  await expect(row(page, "potatis")).toHaveCount(0);
  await press(page, "Ångra");
  await expect(row(page, "potatis")).toHaveCount(1);
  await openTab(page, "Lista");
  await expect(page.getByRole("checkbox", { name: /^kaffe/ })).toBeVisible();
});

test("BR-18 går det inte att spara säger appen det, och mer än 30 varor går inte", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await watch(account, ...Array.from({ length: 30 }, (_, index) => `vara ${String.fromCodePoint(97 + (index % 26))}${index}`));
  await openWatched(page, account);
  await page.getByLabel("Vara att bevaka").fill("kaffe");
  await press(page, "Bevaka");
  await expect(page.getByRole("alert")).toHaveText("Ni kan bevaka högst 30 varor. Sluta bevaka någon först.");
  await expect(page.getByLabel("Vara att bevaka")).toHaveValue("kaffe");
  await page.context().setOffline(true);
  await press(page, "Bevaka");
  await expect(page.getByRole("alert").last()).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
});

/** The Mondays of this week and the seven before it. */
const mondays = ["2020-12-28", "2020-12-21", "2020-12-14", "2020-12-07", "2020-11-30", "2020-11-23", "2020-11-16", "2020-11-09"];
/** As the database saves it when something is ticked off, see purchases.spec.ts. */
const buy = (account: Account, item: string, days: readonly string[]) =>
  runSql(
    `insert into public.purchases (household_id, source, item, bought_on, is_estimated) select household_id, '${item} ' || day, '${item}', day::date, false from public.members, unnest(array['${days.join("','")}']) as day where user_id = '${account.id}'`,
  );
const suggested = (page: Page) => page.getByRole("region", { name: "Ni köper ofta de här också" });

test("BR-18-D det som köps ofta föreslås, och ser ut som senast godkända skärmbild", async ({ page }) => {
  const { account } = await householdWithCoffee();
  buy(account, "havremjölk", mondays.slice(0, 6));
  // On Sundays, which end the weeks. The first is before the eight weeks.
  buy(account, "gul lök", ["2020-11-08", "2020-11-15", "2020-11-22", "2020-11-29", "2020-12-06", "2020-12-13"]);
  buy(account, "ost", ["2020-11-08", ...mondays.slice(0, 4)]);
  buy(account, "kaffe", mondays);
  await openWatched(page, account);
  await expect(suggested(page).getByRole("listitem")).toHaveText([/^havremjölk\s*Köpt 6 av de senaste 8 veckorna/, /^gul lök\s*Köpt 5 av de senaste 8 veckorna/]);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("suggested.png");
  await expectToWorkOnPhones(page);
});

test("BR-18-D ett förslag bevakas eller avböjs med ett tryck, och ett nej gäller hela hushållet och går att ångra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  for (const ware of ["havremjölk", "ost"]) buy(account, ware, mondays);
  await openWatched(page, account);
  await press(page, "Nej tack: ost");
  await latest(page, "Ost föreslås inte igen");
  await expect(page.locator(".toast")).toBeFocused();
  await expect(row(page, "ost")).toHaveCount(0);
  await press(page, "Ångra");
  await expect(suggested(page).getByRole("listitem")).toHaveCount(2);
  await press(page, "Nej tack: ost");
  await expect(suggested(page).getByRole("listitem")).toHaveCount(1);

  await press(page, "Bevaka: havremjölk");
  await latest(page, "Havremjölk bevakas");
  await expect(page.getByRole("list", { name: "Varor ni bevakar" }).getByRole("listitem")).toHaveText([/^havremjölk\s*Alla märken/]);
  await expect(suggested(page)).toHaveCount(0);

  const other = await browser.newPage();
  await other.clock.setFixedTime(monday);
  await openWatched(other, await createAccountInHouseholdOf(account));
  await expect(row(other, "havremjölk")).toBeVisible();
  await expect(suggested(other)).toHaveCount(0);
});

test("BR-18-D går svaret inte att spara säger appen det, och förslaget står kvar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  buy(account, "ost", mondays);
  await openWatched(page, account);
  await expect(suggested(page)).toBeVisible();
  await page.context().setOffline(true);
  for (const answer of ["Nej tack: ost", "Bevaka: ost"]) {
    await press(page, answer);
    await latest(page, "Det sparades inte. Kontrollera nätet och försök igen.");
    await expect(row(page, "ost")).toBeVisible();
  }
});

test("BR-18-D går det inte att se vad hushållet har sagt nej till föreslås inget, och resten av skärmen fungerar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  buy(account, "ost", mondays);
  await page.route("**/rest/v1/declined_wares*", (route) => route.fulfill({ status: 400 }));
  await openWatched(page, account);
  await expect(page.getByText("Ni bevakar inget än.")).toBeVisible();
  await expect(suggested(page)).toHaveCount(0);
});
