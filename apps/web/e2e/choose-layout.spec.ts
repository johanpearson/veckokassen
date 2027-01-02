import { expect, type Locator, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, signIn } from "./accounts";
import { chooseRecipe, planWeek } from "./choose-recipe";
import { goTo, monday } from "./open-list";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const suggestions = (page: Page) => page.getByRole("listitem").filter({ has: page.getByRole("button", { name: /^(Ta bort|Välj) / }) });
const card = (page: Page) => page.locator("summary", { hasText: "Matlådor" });
const clear = (page: Page) => page.getByRole("button", { name: "Rensa veckan" });
const topOf = async (element: Locator) => (await element.boundingBox())?.y ?? Number.NaN;
const bottomOf = (element: Locator) => element.evaluate((node) => node.getBoundingClientRect().bottom);
const openWeek = async (page: Page, choices: object) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { lunchboxes: 4, ...choices });
  await page.setViewportSize({ width: 360, height: 741 });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(page.getByText(/^(\d) av \1 valda$/)).toBeVisible();
};

test("BR-2-B ett helt förslag syns i 360 x 741 px utan att skrolla, och Matlådor och Rensa veckan ligger under förslagen", async ({ page }) => {
  await openWeek(page, { dinners: 5, fisk: 1, vego: 2, kyckling: 1, snabb: true, enkel: true, priceLevel: "cheapest" });
  // The rows with kcal and the wishes that the recipe meets.
  const facts = suggestions(page).filter({ hasText: /Snabbt|Enkelt/ }).first().locator("a .support").last();
  await expect(facts).toHaveText(/^(Snabbt|Enkelt|Snabbt, enkelt)$/);
  expect(await bottomOf(facts)).toBeLessThanOrEqual(await topOf(page.getByRole("contentinfo")));
  const last = await topOf(suggestions(page).last());
  expect(await topOf(card(page))).toBeGreaterThan(last);
  expect(await topOf(clear(page))).toBeGreaterThan(await topOf(card(page)));

  // With the keyboard, and not under the bar at the bottom.
  await page.getByRole("button", { name: "Visa alla recept" }).focus();
  const pressTabUntil = async (target: Locator) => {
    for (let presses = 0; presses < 6 && !(await target.evaluate((node) => node === document.activeElement)); presses += 1) await page.keyboard.press("Tab");
  };
  for (const each of [card(page), clear(page)]) {
    await pressTabUntil(each);
    await expect(each).toBeFocused();
    expect(await bottomOf(each)).toBeLessThanOrEqual(await topOf(page.getByRole("contentinfo")));
  }
});

test("BR-3-B en matlåda som saknar rätt syns ovanför förslagen, och i kortet medan det är öppet", async ({ page }) => {
  // A single dish has all of them, so what is taken from it has no other dish.
  await openWeek(page, { dinners: 1 });
  const lacking = page.getByText(/matlåd(a|or) saknar rätt/).filter({ visible: true });
  await expect(lacking).toHaveCount(0);
  await card(page).click();
  await page.getByRole("button", { name: /^Färre: / }).click();
  await expect(lacking).toHaveText("1 matlåda saknar rätt. Öppna Matlådor och välj en.");
  expect(await topOf(lacking)).toBeGreaterThan(await topOf(card(page)));
  await card(page).click();
  await expect(lacking).toHaveText("1 matlåda saknar rätt. Öppna Matlådor under förslagen och välj en.");
  expect(await topOf(lacking)).toBeLessThan(await topOf(suggestions(page).first()));
});

test("BR-1-C, BR-4-E varje recept säger vilka av de valda önskemålen som det uppfyller", async ({ page }) => {
  const account = await createAccountWithHousehold();
  // Quick and simple, and nobody knows its nutrition.
  await chooseRecipe(account, "Okänd gryta", ["kyckling", "gojibär"], { day: 2 });
  await planWeek(account, { snabb: true, enkel: true });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  const inWeek = suggestions(page).filter({ has: page.getByRole("button", { name: /^Ta bort / }) });
  const wishes = (recipes: Locator) => recipes.locator("a .support").filter({ hasText: /^(snabbt|enkelt|kalorisnålt|bra matlåda)/i });
  await expect(wishes(inWeek)).toHaveText("Snabbt, enkelt");
  await expectToWorkOnPhones(page);

  const choose = async (choices: object) => {
    await planWeek(account, choices);
    await page.reload();
    await expect(inWeek).toContainText("Okänd gryta");
  };
  await choose({ snabb: false, enkel: false });
  await expect(wishes(suggestions(page))).toHaveCount(0);
  await choose({ kalorisnål: true });
  await expect(wishes(suggestions(page)).first()).toHaveText("Kalorisnålt");
  await expect(wishes(inWeek)).toHaveCount(0);
  await choose({ kalorisnål: false, matlåda: true });
  await expect(wishes(inWeek)).toHaveCount(0);
  await page.getByRole("button", { name: "Byt Okänd gryta" }).click();
  await expect(inWeek).not.toContainText("Okänd gryta");
  await expect(wishes(inWeek)).toHaveText("Bra matlåda");
});

test("BR-13-A fakta står i grupper, tal och enhet bryts inte isär, och kortet är inte högre än när det var en mening", async ({ page }) => {
  await openWeek(page, { dinners: 5, fisk: 1, vego: 2, kyckling: 1, priceLevel: "cheapest" });
  const card = suggestions(page).filter({ hasText: "matlåda" }).first();
  const facts = card.locator("a .support");
  await expect(facts).toHaveText([/^\d+ min, 1 matlåda$/, /^ca \d+\skr\/portion$/, /^\d+\skcal\/portion, Veckokassen$/]);
  // The source is too long to be beside the kcal.
  expect(await facts.evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height))).toEqual([18, 18, 36]);
  // As one sentence, each of its three rows was 22 px.
  expect((await card.boundingBox())?.height).toBeLessThanOrEqual(170);
});
