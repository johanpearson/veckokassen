import { expect, type Locator, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, signIn } from "./accounts";
import { planWeek } from "./choose-recipe";
import { goTo, monday, title } from "./open-list";
import { openChoices } from "./plan-screen";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const topOf = async (element: Locator) => (await element.boundingBox())?.y ?? Number.NaN;
const bottomOf = (element: Locator) => element.evaluate((node) => node.getBoundingClientRect().bottom);
const group = (page: Page, name: string) => page.getByRole("region", { name });
/** The same choices on Planera and Standardval. */
async function expectGroups(page: Page) {
  const fish = group(page, "Hur ofta?").getByRole("group", { name: "Fisk" });
  await expect(fish.getByRole("radio")).toHaveCount(5);
  await fish.getByRole("radio", { name: "Fisk 2" }).check();
  await expect(fish.getByRole("radio", { name: "Fisk Fritt" })).not.toBeChecked();
  await expect(group(page, "Gärna").getByRole("button")).toHaveCount(7);
  await expect(group(page, "Pris").getByRole("button")).toHaveCount(3);
}

test("BR-1, BR-5 Planera visar valen i grupper med segment, chips och plus och minus", { tag: "@webkit" }, async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.getByRole("radio", { name: "Nästa vecka" }).check();
  await openChoices(page);
  await expect(page.getByRole("button", { name: "Fler: Middagar" })).toBeVisible();
  await expectGroups(page);
  await expectToWorkOnPhones(page);
});

test("BR-1-C Planera säger att det inte blir något långkok när Snabbt och Långkok är valda men helgen inte planeras", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.getByRole("radio", { name: "Nästa vecka" }).check();
  await openChoices(page);
  const about = page.getByText("Långkok läggs på helgen, och den här veckan har ingen middag då.");
  await page.getByRole("button", { name: "Långkok" }).click();
  await expect(page.getByRole("button", { name: "Långkok" })).toHaveAttribute("aria-pressed", "true");
  await expect(about).toBeHidden();
  await page.getByRole("button", { name: "Snabbt" }).click();
  // Seven dinners.
  await expect(about).toBeHidden();
  for (const left of ["6", "5"]) {
    await page.getByRole("button", { name: "Färre: Middagar" }).click();
    await expect(page.getByRole("group", { name: "Middagar" }).getByRole("status")).toHaveText(left);
  }
  await expect(about).toBeVisible();
  await expectToWorkOnPhones(page);
  // Saturday too.
  await page.getByRole("button", { name: "Fler: Middagar" }).click();
  await expect(about).toBeHidden();
});

test("BR-13-A Hitta recept går fritt från dockan när sidan är längst ner", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  const button = page.getByRole("link", { name: "Hitta recept" });
  const expectRoom = async () => {
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 740 });
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      expect((await topOf(page.locator(".dock"))) - (await bottomOf(button))).toBeGreaterThanOrEqual(40);
    }
  };
  await expect(button).toBeVisible();
  await expectRoom();
  await openChoices(page);
  await expect(group(page, "Pris")).toBeVisible();
  await expectRoom();
});

test("BR-1, BR-3 Standardval visar samma grupper, och allergierna i ett eget kort", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "standardval");
  await expectGroups(page);
  await page.getByText("Allergier och ogillat").click();
  await expect(page.locator(".surface-milk").getByRole("button", { name: "Jordnötter" })).toBeVisible();
  await expectToWorkOnPhones(page);
});

test("BR-2 valda förslag har en ram, och veckans dagar, antalet och vägen till listan syns medan man väljer", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await planWeek(account, { dinners: 2 });
  await signIn(page, account);
  await goTo(page, "Hitta recept");
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  const isMarked = (isIn: boolean) => page.getByRole("listitem").filter({ has: page.getByRole("button", { name: isIn ? /^Ta bort / : /^Välj / }) });
  await expect(isMarked(true)).toHaveCount(2);
  for (const each of await isMarked(true).all()) await expect(each).toHaveCSS("outline-style", "solid");
  await expect(isMarked(false).first()).toHaveCSS("outline-style", "none");
  // The time, the price and the energy, with the plate.
  await expect(isMarked(true).first()).toContainText(/\d+ minca \d+\skr\/portion\d+\skcal\/portion/);
  await isMarked(false).last().scrollIntoViewIfNeeded();
  await expect(page.getByRole("list", { name: "Valda recept" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("2 av 2 valda")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("link", { name: "Till inköpslistan" })).toBeInViewport({ ratio: 1 });
  // Lower than the dock and close to it, so that they do not look like two docks.
  const bar = page.getByRole("contentinfo");
  expect((await bar.boundingBox())?.height).toBeLessThanOrEqual(48);
  expect((await topOf(page.locator(".dock"))) - (await bottomOf(bar))).toBeLessThanOrEqual(8);
  await expectToWorkOnPhones(page);
});

test("BR-1-B, BR-2-B, BR-13-B veckan och mattyperna går att byta med piltangenterna, och fokus är kvar", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await openChoices(page);
  const radio = (name: string) => page.getByRole("radio", { name });
  await radio("Fisk Fritt").focus();
  for (const name of ["Fisk 3", "Fisk 2"]) {
    await page.keyboard.press("ArrowLeft");
    await expect(radio(name)).toBeChecked();
    await expect(radio(name)).toBeFocused();
  }
  await goTo(page, "Hitta recept");
  await radio("Den här veckan").focus();
  for (const [key, name, week] of [["ArrowRight", "Nästa vecka", 1], ["ArrowLeft", "Den här veckan", 53]] as const) {
    await page.keyboard.press(key);
    await expect(title(page)).toHaveText(`Vad blir det vecka ${week}?`);
    await expect(radio(name)).toBeFocused();
  }
});
