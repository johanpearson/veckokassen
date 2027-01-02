import { expect, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, fillAndSignIn, openTab } from "./accounts";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { openMenu } from "./list-sheets";
import { goTo, monday, title } from "./open-list";
import { openChoices } from "./plan-screen";
import { showWholePage } from "./whole-page";
import { expectNoAxeErrors } from "./works-on-phones";

test.use({ colorScheme: "dark" });
test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const ownRecipes = [
  ["Laxpasta", "600 g laxfilé"],
  ["Linsgryta", "3 dl röda linser"],
  ["Kycklingsoppa", "600 g kycklingfilé"],
  ["Köttfärssås", "500 g nötfärs"],
] as const;

async function expectScreen(page: Page, name: string) {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    scrollTo(0, 0);
  });
  await expectNoAxeErrors(page);
  await expect(page).toHaveScreenshot(`${name}.png`);
}

test("BR-13-C huvudskärmarna ser ut som senast godkända skärmbilder i mörkt läge, utan axe-fel", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { fisk: 2, vego: 2, nöt: 1, snabb: true });
  await page.goto("planera");
  await expect(title(page)).toHaveText("Logga in");
  await expectScreen(page, "sign-in");
  await fillAndSignIn(page, account);
  await openChoices(page);
  await expectScreen(page, "plan");
  const saved = page.waitForResponse((response) => response.url().endsWith("/rpc/change_week") && response.request().method() === "POST");
  await goTo(page, "Hitta recept");
  await (await saved).finished();
  await expect(page.getByText("7 av 7 valda")).toBeVisible();
  await expectScreen(page, "week");
  await openTab(page, "Hem");
  await expect(page.getByText(/^\d+ varor kvar$/)).toBeVisible();
  await expectScreen(page, "home");
  // Now, since recipes of their own would change the week.
  for (const [name, row] of ownRecipes) await chooseRecipe(account, name, [row], { week: "2020-W20" });
  await page.goto("vara-recept");
  await expect(page.getByRole("link", { name: /^Linsgryta/ })).toBeVisible();
  await expectScreen(page, "recipes");
  await openTab(page, "Lista");
  await expect(title(page)).toHaveText("Inköpslista");
  await expectScreen(page, "list");
  await openMenu(page, "lax");
  await expectScreen(page, "sheet");
  await page.keyboard.press("Escape");
  await openTab(page, "Hushåll");
  await expect(title(page)).toHaveText("Vårt hushåll");
  await expectScreen(page, "family");
});

test("BR-13-C alla tallrikar syns mot den mörka bakgrunden, utan axe-fel", async ({ page }) => {
  await page.goto("tallrikar");
  await expectNoAxeErrors(page);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("plates.png");
});
