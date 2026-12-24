import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccount, createAccountWithHousehold, signIn } from "./accounts";

const recipe = { id: "ris", title: "Ris med lök", url: "https://www.exempel.se/ris", minutes: 20, servings: 4, tags: ["vardag"], rows: ["2 dl ris", "1 gul lök", "en rejäl näve bladpersilja"] };
const trial = { searches: [{ query: "tag=vegetariskt", total: 120 }], recipes: [recipe], calls: 5, remaining: 95, stopped: null };

/** The tests never call ReceptAPI, so the browser gets the function's answer from here. */
async function startWith(page: Page, answer: { status?: number; json?: object }) {
  await page.route("**/functions/v1/prova-receptapi", (route) => route.fulfill({ ...answer, headers: { "access-control-allow-origin": "*" } }));
  await openTrial(page);
  await page.getByRole("button", { name: "Starta provet" }).click();
}
async function openTrial(page: Page) {
  await signIn(page, await createAccountWithHousehold());
  await page.getByRole("link", { name: "Stickprov" }).click();
  await page.getByRole("link", { name: "Prova ReceptAPI" }).click();
}
const summary = (page: Page) => page.getByRole("region", { name: "Resultat" });

test("BR-11-A bara en medlem i ett hushåll når funktionen, och utan nyckel görs inget anrop", async () => {
  const ask = async (token?: string) => (await callSupabase("/functions/v1/prova-receptapi", { method: "POST" }, token)).status;
  expect(await ask()).toBe(401);
  expect(await ask((await createAccount()).token)).toBe(403);
  // The local Supabase has no key.
  expect(await ask((await createAccountWithHousehold()).token)).toBe(501);
});

test("BR-11-D raderna visas med tolkning och källa, och en markerad rad räknas som fel", async ({ page }) => {
  await startWith(page, { json: trial });
  await expect(summary(page)).toContainText("1 recept, 3 rader: 2 säkra, 1 osäkra, 0 felaktiga");
  await page.getByRole("button", { name: "Fel: 1 gul lök" }).click();
  await expect(summary(page)).toContainText("1 recept, 3 rader: 1 säkra, 1 osäkra, 1 felaktiga");
  await expect(summary(page)).toContainText("Källor: exempel.se 1");
  await expect(page.getByRole("link", { name: "Data från ReceptAPI – receptapi.se" })).toHaveAttribute("href", "https://receptapi.se");
  await expect(page.getByRole("region", { name: recipe.title }).getByRole("link")).toHaveAttribute("href", recipe.url);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole("link", { name: "Tillbaka till Stickprov" }).click();
  await expect(page.getByRole("dialog", { name: "Lämna utan att spara?" })).toBeVisible();
});

test("BR-11-A ett stoppat prov går inte att starta om härifrån", async ({ page }) => {
  await startWith(page, { json: { searches: [], recipes: [], calls: 1, remaining: null, stopped: { status: 429 } } });
  await expect(page.getByRole("alert")).toHaveText("Provet stoppades. Kör det inte igen, utan skicka resultatet först.");
  await expect(summary(page)).toContainText("Stoppat med svar 429");
  await expect(page.getByRole("button", { name: "Starta provet" })).toHaveCount(0);
});

test("BR-11-A saknas nyckeln säger appen vad som ska göras", async ({ page }) => {
  await startWith(page, { status: 501 });
  await expect(page.getByRole("status")).toHaveText("Nyckeln saknas. Lägg den i Supabase som RECEPTAPI_KEY.");
});

test("BR-11-A medan provet pågår går det inte att lämna sidan och starta ett till", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/functions/v1/prova-receptapi", async (route) => {
    await held;
    await route.fulfill({ json: trial, headers: { "access-control-allow-origin": "*" } });
  });
  await openTrial(page);
  await page.getByRole("button", { name: "Starta provet" }).click();
  await page.getByRole("link", { name: "Tillbaka till Stickprov" }).click();
  await expect(page.getByRole("status")).toHaveText("Hämtar recepten. Det tar upp till en minut.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prova ReceptAPI");
  release();
  await expect(summary(page)).toBeVisible();
});

test("BR-11-A utan svar går provet inte att starta om, eftersom det kan ha gjort anrop", async ({ page }) => {
  await startWith(page, { status: 504 });
  await expect(page.getByRole("status")).toHaveText("Vi fick inget svar. Provet kan ändå ha gjort anrop, så kör det inte igen utan säg till först.");
  await expect(page.getByRole("button", { name: "Starta provet" })).toHaveCount(0);
});
