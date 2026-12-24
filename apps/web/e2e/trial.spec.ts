import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccount, createAccountWithHousehold, signIn } from "./accounts";

const prices = { regular: 40, member: 30, multi: null, memberMulti: null, effective: 30, offer: { price: 30, normal: 45, label: "30 kr med kort", hasEnd: true } };
const product = { name: "Smör Normalsaltat", brand: "Exempel", amount: 500, unit: "g", isByWeight: false, isAvailable: true, hasBarcode: true, prices };
const trial = {
  store: { name: "Exempelbutiken", isWhole: true },
  isUsedUp: false,
  found: [{ ware: "smör", products: [product] }, { ware: "gurka", products: [{ ...product, name: "Gurkmix" }] }, { ware: "ägg", products: [] }],
  usage: { rowsPerDay: 2000, rowsToday: 2, expires: null },
  calls: 5,
  stopped: null,
};

/** The tests never call Primat, so the browser gets the function's answers from here. Returns the questions. */
async function startWith(page: Page, ...answers: { status?: number; json?: object }[]) {
  const asked: unknown[] = [];
  await page.route("**/functions/v1/prova-primat", async (route) => {
    if (route.request().method() === "POST") asked.push(route.request().postDataJSON());
    await route.fulfill({ ...(answers[asked.length - 1] ?? answers.at(-1)), headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
  });
  await signIn(page, await createAccountWithHousehold());
  await page.getByRole("link", { name: "Stickprov" }).click();
  await page.getByRole("link", { name: "Prova Primat" }).click();
  await start(page);
  return asked;
}
async function start(page: Page) {
  await page.getByLabel("Ort eller postnummer").fill("Exempelstad");
  await page.getByRole("button", { name: "Starta provet" }).click();
}
const summary = (page: Page) => page.getByRole("region", { name: "Resultat" });

test("BR-6-B bara en medlem i ett hushåll når funktionen, och utan nyckel görs inget anrop", async () => {
  const body = JSON.stringify({ place: "Exempelstad", chain: "ica" });
  const ask = async (token?: string) => (await callSupabase("/functions/v1/prova-primat", { method: "POST", body }, token)).status;
  expect(await ask()).toBe(401);
  expect(await ask((await createAccount()).token)).toBe(403);
  // The local Supabase has no key.
  expect(await ask((await createAccountWithHousehold()).token)).toBe(501);
});

test("BR-6-B varorna visas per butik med alla priser, och en markerad vara räknas som fel", async ({ page }) => {
  const asked = await startWith(page, { json: trial });
  await expect(summary(page)).toContainText("ICA (hela sortimentet): 1 säkra, 1 osäkra, 1 finns inte, 0 fel.");
  expect(asked).toEqual(["ica", "citygross", "lidl"].map((chain) => ({ place: "Exempelstad", chain })));
  const ica = page.getByRole("region", { name: "ICA" });
  await expect(ica).toContainText("Smör Normalsaltat, Exempel, 500 g");
  await expect(ica).toContainText('Pris 40 kr, med kort 30 kr, kampanjpris 30 kr, kampanj "30 kr med kort", ordinarie 45 kr');
  await expect(ica).toContainText("Osäker, 1 träffGurkmix");
  await ica.getByRole("button", { name: "Fel: smör" }).click();
  await expect(summary(page)).toContainText("ICA (hela sortimentet): 0 säkra, 1 osäkra, 1 finns inte, 1 fel.");
  await expect(summary(page)).toContainText("City Gross (hela sortimentet): 1 säkra");
  await expect(page.getByRole("link", { name: "Prisdata från primat.nu" })).toHaveAttribute("href", "https://primat.nu");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole("link", { name: "Tillbaka till Stickprov" }).click();
  await expect(page.getByRole("dialog", { name: "Lämna utan att spara?" })).toBeVisible();
});

test("BR-6-B nekas vi söks inga fler butiker, och provet går inte att starta om härifrån", async ({ page }) => {
  const asked = await startWith(page, { json: trial }, { json: { ...trial, found: [], stopped: { status: 429 } } });
  await expect(page.getByRole("alert")).toHaveText("Provet stoppades. Kör inte provet igen, utan säg till Claude först.");
  await expect(summary(page)).toContainText("City Gross: stoppat med svar 429");
  expect(asked).toHaveLength(2);
  await expect(summary(page)).toContainText("Lidl: inte provad");
  await expect(page.getByRole("button", { name: "Starta provet" })).toHaveCount(0);
});

test("BR-10-B ett svar som inte gick att läsa stoppar inte de andra butikerna", async ({ page }) => {
  const asked = await startWith(page, { json: { ...trial, found: [], stopped: { status: null } } }, { json: trial });
  await expect(summary(page)).toContainText("ICA: stoppat utan läsbart svar");
  expect(asked).toHaveLength(3);
});

test("BR-6-B en felstavad ort går att rätta", async ({ page }) => {
  await startWith(page, { status: 422 }, { json: trial });
  await expect(page.getByRole("status")).toHaveText("Primat hittar inte orten. Kontrollera stavningen eller skriv postnumret.");
  await start(page);
  await expect(summary(page)).toBeVisible();
});

test("BR-6-B saknas nyckeln säger appen vad som ska göras", async ({ page }) => {
  await startWith(page, { status: 501 });
  await expect(page.getByRole("status")).toHaveText("Nyckeln saknas. Lägg den i Supabase som PRIMAT_API_KEY.");
});

test("BR-6-B utan svar går provet inte att starta om, eftersom det kan ha hämtat rader", async ({ page }) => {
  await startWith(page, { status: 504 });
  await expect(page.getByRole("status")).toHaveText("Vi fick inget svar. Kör inte provet igen, utan säg till Claude först.");
  await expect(page.getByRole("button", { name: "Starta provet" })).toHaveCount(0);
});
