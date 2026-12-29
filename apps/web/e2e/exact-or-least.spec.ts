import { expect, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, signIn } from "./accounts";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { goTo, monday } from "./open-list";
import { openChoices, option } from "./plan-screen";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const change = async (page: Page, name: string) => {
  const saved = page.waitForResponse((response) => response.url().includes("/rpc/change_week_plan") && response.request().method() === "POST");
  await option(page, name).click();
  expect((await saved).ok()).toBe(true);
};
const fishButton = (page: Page) => page.getByRole("button", { name: /^Fisk/ });

test("BR-1-D en siffra börjar som minst, och bara den har ett val", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await openChoices(page);
  await expect(fishButton(page)).toHaveCount(0);
  await change(page, "Fisk 2");
  await expect(fishButton(page)).toHaveAccessibleName("Fisk minst. Byt till exakt");
  await expectToWorkOnPhones(page);
  await change(page, "Fisk 0");
  await expect(fishButton(page)).toHaveCount(0);
});

test("BR-1-D ett tryck gör siffran exakt, och det finns kvar efter omladdning och när siffran ändras", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { fisk: 2, vego: 1, atLeast: ["fisk", "vego"] });
  await signIn(page, account);
  await openChoices(page);
  await change(page, "Fisk minst. Byt till exakt");
  await expect(fishButton(page)).toBeFocused();
  await change(page, "Fisk 1");
  await page.reload();
  await expect(page.getByText("Gånger i veckan: fisk 1, vego minst 1.")).toBeVisible();
});

test("BR-1-D fler rätter än minst är ingen avvikelse, men färre är det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { vego: 1, fisk: 1, atLeast: ["vego", "fisk"] });
  for (const name of ["Aaa ett", "Aaa två"]) await chooseRecipe(account, name, ["2 dl ris"]);
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  const counts = page.getByRole("main").getByRole("status").first();
  await expect(counts).toHaveText("Fisk 0, minst 1Vego 2, minst 1");
  await expect(counts.locator("strong")).toHaveText("Fisk 0, minst 1");
});
