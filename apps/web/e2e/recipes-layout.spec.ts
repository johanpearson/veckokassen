import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountWithHousehold, signIn } from "./accounts";
import { addSheet, fetchLink, linkField, linkStatus, openAdd } from "./add-recipe";
import { expectStill } from "./works-on-phones";

const names = ["Ugnslax med dill och potatis", "Kycklingfajitas i ugn", "Pasta med ärtor och citron", "Högrevschili med svarta bönor, lime och rostad majs", "Linsgryta"];
const cards = (page: Page) => page.getByRole("main").getByRole("listitem");
async function open(page: Page, titles = names) {
  const { token, ...account } = await createAccountWithHousehold();
  const ingredients = [{ original: "400 g ris", status: "clear", item: "ris", amount: 400, unit: "g" }];
  for (const [index, title] of titles.entries()) {
    const recipe = { title, ingredients, minutes: 30, servings: 4, source_url: `https://www.exempel.se/${index}` };
    expect((await callSupabase("/rest/v1/rpc/save_recipe", { method: "POST", body: JSON.stringify(recipe) }, token)).ok).toBe(true);
  }
  await signIn(page, account);
  await page.goto("vara-recept");
  await expect(cards(page)).toHaveCount(titles.length);
}

test("BR-12-B sökningen och filtren ligger överst, och minst fyra recept syns utan att skrolla", async ({ page }) => {
  await open(page);
  const top = async (role: "searchbox" | "listitem") => (await page.getByRole("main").getByRole(role).first().boundingBox())?.y;
  expect(await top("searchbox")).toBeLessThan(120);
  for (const name of ["Alla", "Från nätet", "Egna", "Kalorisnålt", "Proteinrikt", "Fiberrikt"]) {
    const chip = await page.getByRole("main").getByRole("button", { name, exact: true }).boundingBox();
    expect(chip?.y).toBeGreaterThan((await top("searchbox")) ?? 0);
    expect(chip?.y).toBeLessThan((await top("listitem")) ?? 0);
  }
  const dock = await page.locator(".dock").boundingBox();
  const fourth = await cards(page).nth(3).boundingBox();
  expect((fourth?.y ?? 0) + (fourth?.height ?? 0)).toBeLessThan(dock?.y ?? 0);
});

test("BR-14-A dockan ligger längst ner även när listan är kort", async ({ page }) => {
  await open(page, ["Linsgryta"]);
  const dock = await page.locator(".dock").boundingBox();
  expect((dock?.y ?? 0) + (dock?.height ?? 0)).toBeGreaterThan(820);
});

test("BR-11-B plusknappen öppnar ett ark med en länk och ett eget recept, som håller på små mobiler och saknar axe-fel", async ({ page }) => {
  await open(page);
  await expect(linkField(page)).toHaveCount(0);
  for (const width of [390, 375, 360]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await openAdd(page);
  await expect(linkField(page)).toBeFocused();
  await expect(addSheet(page).getByRole("link", { name: "Skriv eget" })).toBeVisible();
  for (const width of [375, 360]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.locator(".sheet-content").evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBe(0);
  }
  await expectStill(page);
  for (const target of await addSheet(page).locator("button, input, a").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page).toHaveScreenshot("add-recipe.png");
  await page.keyboard.press("Escape");
  await expect(addSheet(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lägg till recept" })).toBeFocused();
});

test("BR-11-B stängs arket medan receptet hämtas öppnas inget när det är klart", async ({ page }) => {
  await open(page, ["Linsgryta"]);
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/functions/v1/importera-recept", async (route) => {
    await answered;
    await route.fulfill({ json: { title: "Sen", minutes: 1, servings: 1, url: "https://www.exempel.se/", ingredients: [] }, headers: { "access-control-allow-origin": "*" } });
  });
  await fetchLink(page, "https://www.exempel.se/");
  await expect(linkStatus(page)).toHaveText("Hämtar receptet.");
  await addSheet(page).getByRole("button", { name: "Stäng" }).click();
  const late = page.waitForResponse("**/functions/v1/importera-recept");
  answer();
  await late;
  await page.waitForTimeout(300);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Våra recept");
  await openAdd(page);
  await expect(linkField(page)).toHaveValue("");
  await expect(linkStatus(page)).toBeEmpty();
});
