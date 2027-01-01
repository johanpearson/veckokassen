import { expect, type Locator, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, signIn } from "./accounts";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { goTo } from "./open-list";
import { openChoices } from "./plan-screen";
import { expectNoAxeErrors } from "./works-on-phones";

const friday = new Date(2021, 0, 1, 12);
const fourDinners = { dinners: 4, fisk: 1, vego: 2, kyckling: 1 };
const bottomOf = (element: Locator) => element.evaluate((node) => node.getBoundingClientRect().bottom);
const expectAboveTabs = async (page: Page) => expect(await bottomOf(page.getByRole("link", { name: "Hitta recept" }))).toBeLessThanOrEqual((await page.locator(".dock").boundingBox())?.y ?? Number.NaN);
const summary = (page: Page) => page.locator(".plan-summary");

test.beforeEach(({ page }) => page.clock.setFixedTime(friday));

test("BR-1-B, BR-15-C med tre dagar kvar visar Planera och Välj recept samma mattyper, och Planera säger varför de är färre", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, fourDinners);
  await page.setViewportSize({ width: 360, height: 741 });
  await signIn(page, account);
  await expect(summary(page)).toContainText("3 middagar");
  await expect(summary(page)).toContainText("Gånger i veckan: fisk 1, vego 1, kyckling 1");
  await expect(page.getByText("Färre vego, eftersom tre dagar är kvar.", { exact: true })).toBeVisible();

  // All of it above the tabs, without scrolling.
  await expectAboveTabs(page);

  await goTo(page, "Hitta recept");
  await expect(page.locator(".type-counts")).toHaveText(/Fisk \d av 1.*Vego \d av 1.*Kyckling \d av 1/);

  // What the household has chosen is still there.
  await goTo(page, "Planera");
  await openChoices(page);
  await expect(page.getByRole("group", { name: /^Vego/ }).getByRole("radio", { name: "2" })).toBeChecked();
});

test("BR-1-B, BR-13-A Hitta recept syns hela ovanför flikarna i 360 px, hur många val veckan än har, och täcker inte det som har fokus", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { ...fourDinners, lunchboxes: 4, children: ["child_1_3"], snabb: true, enkel: true, matlåda: true, priceLevel: "budget", dearerWeekend: true, useUp: ["grädde"] });
  await page.setViewportSize({ width: 360, height: 741 });
  await signIn(page, account);
  await expect(page.getByText(/^Färre vego/)).toBeVisible();
  const button = page.getByRole("link", { name: "Hitta recept" });
  await expectAboveTabs(page);
  await openChoices(page);
  await expectAboveTabs(page);
  const last = page.getByRole("button", { name: /^Ta bort grädde/ });
  await last.focus();
  expect(await bottomOf(last)).toBeLessThanOrEqual((await button.boundingBox())?.y ?? Number.NaN);
  await expectNoAxeErrors(page);

  // It keeps its place when the finger leaves the field, or the press would be lost.
  await page.getByRole("textbox", { name: "Behöver ätas upp" }).focus();
  await button.click();
  await expect(page.locator(".type-counts")).toBeVisible();
});

test("BR-15-C en rätt på en dag som har gått räknas med på båda skärmarna", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, fourDinners);
  await chooseRecipe(account, "Aaa måndag", ["salt"], { day: 1 });
  await signIn(page, account);
  await expect(summary(page)).toContainText("4 middagar");
  await expect(summary(page)).toContainText("Gånger i veckan: fisk 1, vego 2, kyckling 1");
  await expect(page.getByText(/^Färre /)).toHaveCount(0);
  await openChoices(page);
  await expect(page.getByRole("group", { name: "Middagar", exact: true }).getByRole("status")).toHaveText("4");
  await goTo(page, "Hitta recept");
  await expect(page.locator(".type-counts")).toHaveText(/Fisk \d av 1.*Vego \d av 2.*Kyckling \d av 1/);
});
