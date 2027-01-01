import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold, runSql, signIn } from "./accounts";
import { chooseRecipe, thisWeek } from "./choose-recipe";
import { monday } from "./open-list";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const reset = "Återställ statistiken";
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const costs = (page: Page) => page.getByRole("region", { name: "Mat per vecka" });
const eaten = (page: Page) => page.getByRole("region", { name: "Vad ni har ätit" });
const common = (page: Page) => page.getByRole("region", { name: "Era vanligaste rätter" });
interface Purchase {
  readonly day: string;
  readonly kronor: number;
}
const buy = ({ id }: Account, { day, kronor }: Purchase) =>
  runSql(`insert into public.purchases (household_id, source, item, bought_on, kronor, is_estimated) select household_id, 'test ${day}', 'vara', '${day}', ${kronor}, true from public.members where user_id = '${id}'`);
const eatSalmon = (account: Account, week: string) => chooseRecipe(account, "Ugnsbakad lax", ["600 g laxfilé", "salt"], { week });

async function createStatistics() {
  const owner = await createAccountWithHousehold();
  buy(owner, { day: "2020-12-21", kronor: 845 });
  buy(owner, { day: "2020-12-28", kronor: 792 });
  for (const week of ["2020-W51", "2020-W52"]) await eatSalmon(owner, week);
  return owner;
}
async function expectStatistics(page: Page) {
  await expect(costs(page)).toContainText("845 kr");
  await expect(eaten(page)).toContainText("Fisk 100 %");
  await expect(common(page)).toContainText("2 gånger");
}
async function expectNoStatistics(page: Page) {
  for (const part of [costs(page), eaten(page), common(page)]) {
    await expect(part).toContainText("Kommer ");
    await expect(part.getByRole("listitem")).toHaveCount(0);
  }
}

test("BR-20-C ägaren återställer statistiken efter en fråga, och den räknas på nytt från dagen efter", async ({ page }) => {
  const owner = await createStatistics();
  await signIn(page, owner, "familj");
  await expectStatistics(page);

  await press(page, reset);
  await expect(page.getByRole("dialog")).toContainText("Statistiken börjar om för hela hushållet. Kostnaden räknas från och med i morgon och rätterna i hela veckor.");
  await expectToWorkOnPhones(page);
  await press(page, "Avbryt");
  await expectStatistics(page);

  await press(page, reset);
  await press(page, "Återställ");
  await expect(page.getByText("Statistiken är återställd.")).toBeVisible();
  await expectNoStatistics(page);

  buy(owner, { day: "2020-12-29", kronor: 100 });
  await eatSalmon(owner, thisWeek);
  await page.clock.setFixedTime(new Date(2021, 0, 4, 12));
  await page.reload();
  await expect(costs(page).getByRole("listitem")).toHaveText([/v\. 51\s*Inga priser/, /v\. 52\s*Inga priser/, /v\. 53\s*100\skr/, /v\. 1, nu\s*Inga priser/]);
  await expect(eaten(page)).toContainText("Fisk 100 %");
  await expect(common(page)).toContainText("Kommer efter två veckor med samma rätt.");
});

test("BR-20-C på en söndag räknas rätterna från nästa vecka", async ({ page }) => {
  const owner = await createStatistics();
  await page.clock.setFixedTime(new Date(2020, 11, 27, 12));
  await signIn(page, owner, "familj");
  await press(page, reset);
  await press(page, "Återställ");
  await expect(page.getByText("Statistiken är återställd.")).toBeVisible();
  await page.clock.setFixedTime(monday);
  await page.reload();
  await expect(eaten(page)).toContainText("Kommer när en vecka med recept har gått.");
  await expect(costs(page)).toContainText("792 kr");
  await expect(costs(page)).not.toContainText("845 kr");
});

test("BR-20-C går det inte att återställa står det, och statistiken är kvar", async ({ page }) => {
  await signIn(page, await createStatistics(), "familj");
  await expectStatistics(page);
  await press(page, reset);
  await page.context().setOffline(true);
  await press(page, "Återställ");
  await expect(page.getByRole("dialog")).toContainText("Det gick inte. Kontrollera nätet och försök igen.");
  await press(page, "Avbryt");
  await expectStatistics(page);
});

test("BR-20-C den som inte är ägare ser statistiken men kan inte återställa den", async ({ page }) => {
  const member = await createAccountInHouseholdOf(await createStatistics());
  await signIn(page, member, "familj");
  await expectStatistics(page);
  await expect(page.getByRole("list", { name: "Medlemmar" }).getByRole("listitem")).toHaveCount(2);
  await expect(page.getByRole("button", { name: reset })).toHaveCount(0);
});
