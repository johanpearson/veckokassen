import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountWithHousehold, signIn } from "./accounts";

const clear = (item: string, amount: number) => ({ original: `${amount} g ${item}`, status: "clear", item, amount, unit: "g" });
const recipes = [
  { title: "Kyckling med ris", ingredients: [clear("kycklingfilé", 600), clear("ris", 200)] },
  { title: "Pasta med smör", ingredients: [clear("pasta", 500), clear("smör", 100)] },
  // Nobody knows what a dragon fruit holds.
  { title: "Fruktsallad", ingredients: [clear("drakfrukt", 400)] },
];

const open = async (page: Page) => {
  const { token, ...account } = await createAccountWithHousehold();
  for (const { title, ingredients } of recipes) {
    const recipe = { title, ingredients, minutes: 30, servings: 4, source_url: `https://www.exempel.se/${title.split(" ")[0]}` };
    expect((await callSupabase("/rest/v1/rpc/save_recipe", { method: "POST", body: JSON.stringify(recipe) }, token)).ok).toBe(true);
  }
  await signIn(page, account);
  await page.goto("vara-recept");
  await expect(titles(page)).toHaveText(["Fruktsallad", "Kyckling med ris", "Pasta med smör"]);
};
const titles = (page: Page) => page.getByRole("main").getByRole("heading", { level: 2 });
const trait = (page: Page, name: string) => page.getByRole("group", { name: "Filtrera på näring" }).getByRole("button", { name });
const source = (page: Page) => page.getByRole("link", { name: "Näringsvärden från Livsmedelsverket" });
const missing = (page: Page) => page.getByText("1 recept visas inte, eftersom appen inte är säker på näringen.");
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("BR-4-D filtren på näring går att slå på och av, visar gränsen och källan, och är kvar efter ett recept", async ({ page }) => {
  await open(page);
  await expect(missing(page)).toHaveCount(0);
  await trait(page, "Kalorisnålt").click();
  await expect(titles(page)).toHaveText(["Kyckling med ris"]);
  await expect(page.getByText("Högst 500 kcal per portion.")).toBeVisible();
  await expect(missing(page)).toBeVisible();
  await expect(source(page)).toBeVisible();
  await trait(page, "Proteinrikt").click();
  await expect(titles(page)).toHaveText(["Kyckling med ris"]);
  await expect(page).toHaveScreenshot("nutrition-filter.png");
  await expectNoAxeErrors(page);

  await page.getByRole("link", { name: "Kyckling med ris" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kyckling med ris");
  await page.goBack();
  for (const name of ["Kalorisnålt", "Proteinrikt"]) await expect(trait(page, name)).toHaveAttribute("aria-pressed", "true");
  await expect(titles(page)).toHaveText(["Kyckling med ris"]);

  for (const name of ["Kalorisnålt", "Proteinrikt"]) await trait(page, name).click();
  await expect(titles(page)).toHaveCount(3);
});

test("BR-4-D utan träff säger appen det, filtren går att ta bort, och skärmen håller i 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await trait(page, "Kalorisnålt").click();
  await page.getByRole("searchbox").fill("pasta");
  await expect(page.getByText("Inget recept här matchar både sökningen och filtren.")).toBeVisible();
  // The recipe without nutrition does not match the search either.
  await expect(missing(page)).toHaveCount(0);
  await page.getByRole("searchbox").fill("finns inte");
  await expect(page.getByText("Inget recept här matchar sökningen.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ta bort filtren" })).toHaveCount(0);
  await page.getByRole("searchbox").fill("");
  await trait(page, "Fiberrikt").click();
  await expect(page.getByText("Inget recept här matchar filtren.")).toBeVisible();
  await expect(source(page)).toBeVisible();
  await expectNoAxeErrors(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("button, input, a").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);

  await page.getByRole("button", { name: "Ta bort filtren" }).click();
  await expect(trait(page, "Kalorisnålt")).toBeFocused();
  await expect(trait(page, "Kalorisnålt")).toHaveAttribute("aria-pressed", "false");
  await expect(titles(page)).toHaveCount(3);
});

test("BR-4-D sökningen är kvar när den sparades av en version utan filter på näring", async ({ page }) => {
  await open(page);
  await page.evaluate(() => history.replaceState({ filter: { tab: "all", query: "pasta" } }, ""));
  await page.reload();
  await expect(titles(page)).toHaveText(["Pasta med smör"]);
});
