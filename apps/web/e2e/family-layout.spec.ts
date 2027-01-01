import { expect, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, runSql, signIn } from "./accounts";
import { chooseRecipe } from "./choose-recipe";
import { monday } from "./open-list";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

type Card = "Mat per vecka" | "Vad ni har ätit" | "Era vanligaste rätter";
const card = (page: Page, name: Card) => page.getByRole("region", { name });
const boxOf = async (page: Page, name: Card) => {
  const box = await card(page, name).boundingBox();
  if (!box) throw new Error(`${name} is not shown`);
  return box;
};
/** How much of its row each bar fills, in percent. */
const barsIn = (page: Page, name: Card) =>
  card(page, name)
    .getByRole("listitem")
    .evaluateAll((rows) => rows.map((row) => Math.round((100 * (row.querySelector("i")?.getBoundingClientRect().width ?? 0)) / row.getBoundingClientRect().width)));

test("BR-20-B kostnaden och mattyperna ligger i två kort bredvid varandra, och varje stapel har namn och värde i text", async ({ page }) => {
  const account = await createAccountWithHousehold();
  runSql(
    `insert into public.purchases (household_id, source, item, bought_on, kronor, is_estimated) select household_id, 'test ' || kronor, 'vara', bought_on::date, kronor, true from public.members, (values ('2020-12-07', 500), ('2020-12-14', 1000), ('2020-12-28', 250)) as bought (bought_on, kronor) where user_id = '${account.id}'`,
  );
  await chooseRecipe(account, "Ugnsbakad lax", ["600 g laxfilé", "salt"], { week: "2020-W52" });
  await chooseRecipe(account, "Kycklinggryta", ["600 g kycklingfilé", "salt"], { week: "2020-W51" });
  await signIn(page, account, "familj");

  const rows = (name: Card) => card(page, name).getByRole("listitem");
  await expect(rows("Mat per vecka")).toHaveText([/^v\. 50\s500\skr$/, /^v\. 51\s1\s000\skr$/, /^v\. 52\sInga priser$/, /^v\. 53, nu\s250\skr$/]);
  await expect(rows("Vad ni har ätit")).toHaveText([/^Fisk\s50 %$/, /^Vego\s0 %$/, /^Kyckling\s50 %$/, /^Kött\s0 %$/]);
  expect(await barsIn(page, "Mat per vecka")).toEqual([50, 100, 0, 25]);
  expect(await barsIn(page, "Vad ni har ätit")).toEqual([50, 0, 50, 0]);
  // Under its text, from the edge.
  for (const bar of await page.locator("main li > i").all()) {
    const starts = await bar.evaluate((element) => [element.getBoundingClientRect().left, element.parentElement?.getBoundingClientRect().left]);
    expect(starts[0]).toBe(starts[1]);
  }
  const [costs, eaten] = [await boxOf(page, "Mat per vecka"), await boxOf(page, "Vad ni har ätit")];
  expect(eaten.y).toBe(costs.y);
  expect(eaten.x).toBeGreaterThan(costs.x + costs.width);
  await expectToWorkOnPhones(page);
});

test("BR-20-B utan historik ryms alla kort på den första skärmen, med korta texter", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "familj");
  await expect(card(page, "Mat per vecka")).toContainText("Kommer när ni bockar av mat med pris.");
  await expect(card(page, "Vad ni har ätit")).toContainText("Kommer när en vecka med recept har gått.");
  await expect(card(page, "Era vanligaste rätter")).toContainText("Kommer efter två veckor med samma rätt.");
  await expect(page.locator("main i")).toHaveCount(0);
  const main = page.getByRole("main");
  for (const [name, path] of [["Standardval", "standardval"], ["Köper ofta", "koper-ofta"], ["Våra butiker", "butiker"], ["Min profil", "profil"]] as const) {
    await expect(main.getByRole("link", { name })).toHaveAttribute("href", new RegExp(`/${path}$`));
  }
  await expect(main.getByRole("button", { name: "Byt namn på hushållet" })).toBeVisible();
  const common = await boxOf(page, "Era vanligaste rätter");
  expect(common.y + common.height).toBeLessThan(450);
});

test("BR-13-A inställningarna ligger i två kort, med det man använder oftast överst och Återställ statistiken sist", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "familj");
  const rowsIn = (name: string) => page.getByRole("region", { name }).locator(".link-row strong");
  await expect(rowsIn("Planering och butiker")).toHaveText(["Standardval", "Våra butiker", "Köper ofta"]);
  await expect(rowsIn("Hushåll och konto")).toHaveText(["Min profil", "Byt namn på hushållet", "Återställ statistiken"]);
  await expectToWorkOnPhones(page);
});

test("BR-13-A långa namn delas inte i onödan och sticker inte ut i 360 och 375 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  // Fits on a line of its own, but not beside the button.
  runSql(`update public.members set name = 'Maximilianaalexandrina' where user_id = '${account.id}'`);
  await signIn(page, account, "familj");
  const names = page.getByRole("banner").getByText("Maximilianaalexandrina");
  for (const width of [360, 375]) {
    await page.setViewportSize({ width, height: 740 });
    expect((await names.boundingBox())?.height).toBeLessThan(30);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
