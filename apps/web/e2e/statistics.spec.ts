import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold, runSql, signIn } from "./accounts";
import { chooseRecipe, nextWeek, thisWeek } from "./choose-recipe";
import { monday } from "./open-list";
import { showWholePage } from "./whole-page";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const householdOf = ({ id }: Account) => `(select household_id from public.members where user_id = '${id}')`;
/** As the database saves it when something is ticked off, see purchases.spec.ts. */
const buy = (account: Account, bought: readonly (readonly [day: string, kronor: number | null])[]) =>
  runSql(
    `insert into public.purchases (household_id, source, item, bought_on, kronor, is_estimated) values ${bought.map(([day, kronor], index) => `(${householdOf(account)}, 'test ${index}', 'vara', '${day}', ${kronor}, true)`).join()}`,
  );
/** The names that are left in the weeks when ReceptAPI has removed the recipes. */
const removeRecipe = (account: Account, title: string, weeks: readonly string[]) =>
  runSql(`insert into public.removed_recipes (household_id, week, title) values ${weeks.map((week) => `(${householdOf(account)}, '${week}', '${title}')`).join()}`);

const part = (page: Page, name: string) => page.getByRole("region", { name });
const rows = (page: Page, name: string) => part(page, name).getByRole("listitem");
const costs = "Mat per vecka";
const eaten = "Vad ni har ätit";
const common = "Era vanligaste rätter";

const pasta = ["300 g spaghetti", "2 dl gröna ärtor", "1 st citron"];
const lentils = ["3 dl röda linser", "1 st gul lök", "300 g spaghetti"];

test("BR-20-B Hushåll visar kostnaden per vecka, fördelningen och de vanligaste rätterna, utan axe-fel och i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await createAccountInHouseholdOf(account);
  runSql(`update public.members set name = 'Alex' where user_id = '${account.id}'`);
  runSql(`insert into public.members (household_id, age_group, portion_factor) select household_id, 'child_1_3', 0.4 from public.members where user_id = '${account.id}'`);
  buy(account, [["2020-12-07", 912], ["2020-12-14", 1000], ["2020-12-20", 104.4], ["2020-12-21", 845], ["2020-12-28", 792], ["2020-12-28", null], ["2020-12-06", 5000]]);
  for (const week of ["2020-W50", "2020-W51", "2020-W52"]) await chooseRecipe(account, "Linsbolognese", lentils, { week });
  for (const week of ["2020-W51", "2020-W52"]) await chooseRecipe(account, "Pasta med ärtor och citron", pasta, { week });
  await chooseRecipe(account, "Ugnsbakad lax", ["600 g laxfilé", "salt"], { week: "2020-W52" });
  await chooseRecipe(account, "Kycklinggryta", ["600 g kycklingfilé", "salt"], { week: "2020-W51" });
  await chooseRecipe(account, "Köttfärssås", ["500 g nötfärs", "salt"], { week: "2020-W50" });
  // Neither the week that is not over, nor one more than a year ago.
  for (const week of [thisWeek, nextWeek, "2019-W50"]) await chooseRecipe(account, "Köttfärssås", ["500 g nötfärs", "salt"], { week });

  await signIn(page, account, "familj");
  await expect(page.getByRole("banner")).toContainText("Alex, Vuxen 2 och ett barn");
  await expect(part(page, costs)).toContainText("Uppskattat, efter det ni har bockat av");
  await expect(rows(page, costs)).toHaveText([/^912 kr\s*v\. 50$/, /^1\s104 kr\s*v\. 51$/, /^845 kr\s*v\. 52$/, /^792 kr\s*v\. 53$/]);
  await expect(rows(page, eaten)).toHaveText(["Fisk 13 %", "Vego 62 %", "Kyckling 13 %", "Kött 12 %"]);
  await expect(rows(page, common)).toHaveText(["Linsbolognese3 gånger", "Pasta med ärtor och citron2 gånger"]);

  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(page).toHaveScreenshot("statistics.png");
  await showWholePage(page);
  await expectToWorkOnPhones(page);
});

test("BR-20-B utan historik står det vad som behövs, i stället för diagram", async ({ page }) => {
  const account = await createAccountWithHousehold();
  buy(account, [["2020-12-28", null]]);
  await chooseRecipe(account, "Linsbolognese", lentils);
  await signIn(page, account, "familj");
  await expect(part(page, costs)).toContainText("Bocka av varor med pris på listan Mat, så visas veckans kostnad här.");
  await expect(part(page, eaten)).toContainText("Här ser ni hur mycket fisk, vego, kyckling och kött ni äter när en vecka med recept har gått.");
  await expect(part(page, common)).toContainText("Här står rätterna som ni har haft mer än en gång.");
  for (const name of [costs, eaten, common]) await expect(rows(page, name)).toHaveCount(0);
  await expectToWorkOnPhones(page);
});

test("BR-20-B en vecka utan priser säger det, i stället för att se gratis ut", async ({ page }) => {
  const account = await createAccountWithHousehold();
  buy(account, [["2020-12-28", 100]]);
  await signIn(page, account, "familj");
  await expect(rows(page, costs)).toHaveText([/Inga priser\s*v\. 50/, /Inga priser\s*v\. 51/, /Inga priser\s*v\. 52/, /100 kr\s*v\. 53/]);
});

test("BR-20-B recept som ReceptAPI har tagit bort räknas med namn, och det står att mattypen är okänd", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Ugnsbakad lax", ["600 g laxfilé", "salt"], { week: "2020-W52" });
  removeRecipe(account, "Nätets paj", ["2020-W50", "2020-W51"]);
  removeRecipe(account, "Ugnsbakad lax", ["2020-W51", thisWeek]);
  await signIn(page, account, "familj");
  await expect(rows(page, common)).toHaveText(["Nätets paj2 gånger", "Ugnsbakad lax2 gånger"]);
  await expect(rows(page, eaten)).toHaveText(["Fisk 100 %", "Vego 0 %", "Kyckling 0 %", "Kött 0 %"]);
  await expect(part(page, eaten)).toContainText("3 rätter är inte med, eftersom vi inte vet vad de innehåller.");
});

test("BR-20-B har veckor gått men ingen mattyp är känd står det, och inte att ni ska vänta", async ({ page }) => {
  const account = await createAccountWithHousehold();
  removeRecipe(account, "Nätets paj", ["2020-W50"]);
  await signIn(page, account, "familj");
  await expect(part(page, eaten)).toHaveText("Vad ni har ätit1 rätt är inte med, eftersom vi inte vet vad den innehåller.");
});

test("BR-20-B när statistiken inte går att hämta står det, och resten av Hushåll fungerar", async ({ page }) => {
  await page.route(/\/rest\/v1\/(purchases|removed_recipes)/, (route) => route.fulfill({ status: 400 }));
  await signIn(page, await createAccountWithHousehold(), "familj");
  for (const name of [costs, eaten, common]) await expect(part(page, name)).toContainText("Vi når inte statistiken. Kontrollera nätet och öppna sidan igen.");
  await expect(page.getByRole("list", { name: "Medlemmar" }).getByRole("listitem")).toHaveCount(1);
});
