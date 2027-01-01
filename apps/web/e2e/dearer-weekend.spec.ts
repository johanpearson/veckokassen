import { expect, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, openTab, signIn } from "./accounts";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { openSum } from "./list-sheets";
import { goTo, monday } from "./open-list";
import { openChoices, option } from "./plan-screen";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const allowed = (page: Page) => page.getByRole("switch", { name: "Tillåt dyrare rätt på helgen" });
/** The change shows before it is saved, so wait for the database too. */
const whenSaved = async (page: Page, change: () => Promise<unknown>) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_") && response.request().method() === "POST");
  await change();
  expect((await saved).ok()).toBe(true);
};
const choose = (page: Page, name: string) => whenSaved(page, () => option(page, name).click());

test("BR-5-D en dyrare rätt på helgen går att tillåta med en budget eller så billigt som möjligt, bara för den veckan", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await openChoices(page);
  await expect(option(page, "Spelar ingen roll")).toBeVisible();
  await expect(allowed(page)).toHaveCount(0);
  await choose(page, "Så billigt som möjligt");
  await expect(allowed(page)).not.toBeChecked();
  await expect(allowed(page)).toHaveAccessibleDescription("Gäller rätten på lördag, eller på fredag om ni inte planerar lördag.");
  await whenSaved(page, () => allowed(page).click());
  await choose(page, "Budget i kronor");
  await expect(allowed(page)).toBeChecked();
  await expectToWorkOnPhones(page);

  await page.reload();
  await expect(page.locator(".plan-summary li")).toHaveText(["2 vuxna och 7 middagar", "Budget 900 kr", "En rätt på helgen får vara dyrare"]);
  await page.getByRole("radio", { name: "Nästa vecka" }).check();
  await openChoices(page);
  await choose(page, "Så billigt som möjligt");
  await expect(allowed(page)).not.toBeChecked();
});

test("BR-5-D valet finns i Standardval och är ifyllt på Planera", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "standardval");
  await choose(page, "Så billigt som möjligt");
  await whenSaved(page, () => allowed(page).click());
  await openTab(page, "Hem");
  await goTo(page, "Planera veckan");
  await expect(page.locator(".plan-summary li")).toHaveText(["2 vuxna och 7 middagar", "Så billigt som möjligt", "En rätt på helgen får vara dyrare"]);
});

test("BR-5-D lördagen får en dyrare rätt när resten av veckan är så billig som möjligt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  // Only the starter pack costs less, and it is the reserve when the price does not matter.
  for (const [name, item] of [["Aaa högrev", "1 kg högrev"], ["Aaa lax", "1 kg laxfilé"], ["Aaa lövbiff", "1 kg lövbiff"]] as const) await chooseRecipe(account, name, [item], { week: "2026-W20" });
  await planWeek(account, { priceLevel: "cheapest", dearerWeekend: true, dinners: 6 });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByRole("contentinfo").getByRole("status")).toHaveText("6 av 6 valda");
  await expect(page.getByRole("button", { name: /^Ta bort Aaa/ })).toHaveCount(1);
  await page.reload();
  await openTab(page, "Hem");
  await expect(page.getByRole("listitem").filter({ hasText: /^Lör/ })).toContainText("Aaa");
});

test("BR-5-D budgeten gäller resten av veckan, och appen säger vad helgens rätt kostar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  // Butter is 60 kr for 500 g and rice 28 kr for 1 kg.
  await chooseRecipe(account, "Aaa smör", ["500 g smör"], { day: 6 });
  await chooseRecipe(account, "Aab ris", ["2 dl ris"], { day: 1 });
  await planWeek(account, { priceLevel: "budget", budget: 30, dearerWeekend: true });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  const budget = page.getByRole("main").locator(".budget");
  await expect(budget).toHaveText("Veckan kostar ca 88 kr. Helgens rätt står för ca 60 kr. Resten ryms i budgeten på 30 kr, och det är ca 2 kr kvar.");
  await goTo(page, "Till inköpslistan");
  await expect(await openSum(page)).toContainText("Ca 2 kr kvar av budgeten. Helgens rätt på ca 60 kr är inte inräknad.");
});

test("BR-5-D Föreslå en ny vecka ger helgen en annan rätt, även när resten bara kan vara densamma", async ({ page }) => {
  // Saturday, so the week can be only the dish that may cost more.
  await page.clock.setFixedTime(new Date(2021, 0, 2, 12));
  const account = await createAccountWithHousehold();
  for (const title of ["Aaa 1", "Aaa 2"]) await chooseRecipe(account, title, ["500 g laxfilé"], { week: "2026-W20" });
  await planWeek(account, { priceLevel: "cheapest", dearerWeekend: true, dinners: 1 });
  await signIn(page, account);
  await page.getByRole("radio", { name: "Den här veckan" }).check();
  await goTo(page, "Hitta recept");
  const chosen = page.getByRole("button", { name: /^Ta bort Aaa/ });
  await expect(chosen).toHaveCount(1);
  const other = (await chosen.getAttribute("aria-label"))?.endsWith("1") ? "Ta bort Aaa 2" : "Ta bort Aaa 1";
  await option(page, "Föreslå en ny vecka").click();
  await page.getByRole("dialog").getByRole("button", { name: "Föreslå en ny vecka" }).click();
  await expect(option(page, other)).toBeVisible();
});
