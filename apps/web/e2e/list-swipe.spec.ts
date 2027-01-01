import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { createAccountInHouseholdOf, createAccountWithHousehold } from "./accounts";
import { basketSummary, openBasket } from "./basket";
import { box, pressAndSave } from "./check-item";
import { chooseRecipe } from "./choose-recipe";
import { drag } from "./drag";
import { monday, openList, openListOnAnotherPhone } from "./open-list";

const basket = (page: Page) => page.getByRole("main").getByRole("status");
const row = (page: Page, name: string) => page.getByRole("listitem").filter({ has: box(page, name) });
const undo = (page: Page) => page.getByRole("button", { name: "Ångra", exact: true });
const chips = (page: Page) => page.getByRole("group", { name: "Hoppa till" }).getByRole("button");
const atHome = (page: Page) => page.getByRole("region", { name: "Har hemma, räknas inte in" }).getByRole("listitem");
const ways = { right: 130, left: -130 };
/** And then how many that are in the basket. */
async function swipe(page: Page, name: string, way: keyof typeof ways, left: string) {
  await drag(page, row(page, name), { x: ways[way] });
  await expect(basket(page)).toHaveText(`${left} i korgen`);
}

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

async function openWares(page: Page, rows = ["600 g potatis", "2 dl ris", "600 g drakfrukt", "salt"]) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", rows);
  await openList(page, account);
  await expect(basket(page)).toHaveText(`0 av ${rows.length} i korgen`);
  return account;
}
async function withoutNetwork(context: BrowserContext, work: () => Promise<void>) {
  await context.setOffline(true);
  await work();
  await context.setOffline(false);
}

test("BR-7-B raderna är högst 46 px höga, och allt som går att trycka på är minst 44 px", async ({ page }) => {
  await openWares(page);
  for (const name of ["potatis 2 kg", "ris 1 kg", "drakfrukt 600 g"]) expect((await row(page, name).boundingBox())?.height).toBeLessThanOrEqual(46);
  await pressAndSave(page, "salt");
  await expect(basketSummary(page)).toBeVisible();
  for (const width of [390, 375, 360]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    for (const target of await page.locator("main :is(button, label, summary):visible").all()) {
      const { width: wide = 0, height = 0 } = (await target.boundingBox()) ?? {};
      expect(Math.min(wide, height)).toBeGreaterThanOrEqual(44);
    }
  }
});

test("BR-7-B chips hoppar till avdelningen, och bara avdelningar med varor kvar har en", async ({ page }) => {
  await openWares(page, ["600 g potatis", "600 g laxfilé", "1 l mjölk", "2 dl ris", "600 g drakfrukt"]);
  await page.setViewportSize({ width: 390, height: 400 });
  await expect(chips(page)).toHaveText(["Grönt", "Kött, fisk", "Mejeri", "Skafferi", "Övrigt"]);
  const heading = page.getByRole("heading", { name: "Mejeri och ägg" });
  await chips(page).filter({ hasText: "Mejeri" }).click();
  await expect(heading).toBeFocused();
  // Just under the bar with the number in the basket.
  const bar = await page.locator(".basket").boundingBox();
  const { y = 0 } = (await heading.boundingBox()) ?? {};
  expect(y - ((bar?.y ?? 0) + (bar?.height ?? 0))).toBeGreaterThanOrEqual(0);
  expect(y - ((bar?.y ?? 0) + (bar?.height ?? 0))).toBeLessThan(24);

  await pressAndSave(page, "mjölk 1 l");
  await expect(chips(page)).toHaveText(["Grönt", "Kött, fisk", "Skafferi", "Övrigt"]);
});

test("BR-7-B, BR-13-A, BR-13-B alla avdelningar får plats på en rad i 360 px, och med större text syns de utan att skrolla i sidled", async ({ page }) => {
  await openWares(page, ["600 g potatis", "600 g laxfilé", "1 l mjölk", "2 dl ris", "600 g drakfrukt"]);
  await page.setViewportSize({ width: 360, height: 741 });
  await expect(chips(page)).toHaveCount(5);
  const boxes = async () => Promise.all((await chips(page).all()).map(async (chip) => (await chip.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }));
  const lines = async () => new Set((await boxes()).map(({ y }) => Math.round(y))).size;
  expect(await lines()).toBe(1);
  for (const { width, height } of await boxes()) expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Frukt och grönt", "Kött och fisk", "Mejeri och ägg", "Skafferi och frys", "Övrigt"]);

  // As a phone with larger text makes them.
  await page.addStyleTag({ content: ".chip { font-size: 26px !important; line-height: 36px !important; }" });
  expect(await lines()).toBeGreaterThan(1);
  for (const { x, width } of await boxes()) expect(x + width).toBeLessThanOrEqual(360 - 20);
});

test("BR-7-B I korgen är hopfälld, visar antalet och går att öppna", async ({ page }) => {
  await openWares(page);
  await expect(basketSummary(page)).toHaveCount(0);
  await pressAndSave(page, "salt");
  await pressAndSave(page, "ris 1 kg");
  await expect(basketSummary(page)).toHaveText("I korgen 2");
  await expect(box(page, "salt")).toHaveCount(0);
  await openBasket(page);
  await expect(box(page, "salt")).toBeChecked();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // It stays open while the person puts things back and forth, also when it has been empty.
  for (const name of ["salt", "ris 1 kg"]) await pressAndSave(page, name);
  await expect(basketSummary(page)).toHaveCount(0);
  await pressAndSave(page, "salt");
  await expect(basketSummary(page)).toHaveText("I korgen 1");
  await expect(box(page, "salt")).toBeVisible();
});

test("BR-7-B bocken fjädrar fram innan varan flyttas till korgen", async ({ page }) => {
  await openWares(page);
  const salt = box(page, "salt");
  const isAnimated = await salt.evaluate(async (input: HTMLInputElement) => {
    input.click();
    await new Promise((resolve) => setTimeout(resolve, 100));
    return input.isConnected && input.checked && (input.nextElementSibling?.getAnimations().length ?? 0) > 0;
  });
  expect(isAnimated).toBe(true);
  await expect(salt).toHaveCount(0);
  await expect(basketSummary(page)).toHaveText("I korgen 1");
});

test("BR-7-B med mindre rörelse flyttas varan till korgen direkt", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openWares(page);
  const isLeft = await box(page, "salt").evaluate(async (input: HTMLInputElement) => {
    input.click();
    await new Promise((resolve) => setTimeout(resolve, 150));
    return input.isConnected;
  });
  expect(isLeft).toBe(false);
});

test("BR-7-B en bock som ändras fram och tillbaka får fjädra klart", async ({ page }) => {
  await openWares(page);
  const isLeft = await box(page, "salt").evaluate(async (input: HTMLInputElement) => {
    const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
    input.click();
    await wait(100);
    input.click();
    await wait(100);
    input.click();
    // The first one is ready after 380 ms, and the last one after 580.
    await wait(260);
    return input.isConnected && input.checked;
  });
  expect(isLeft).toBe(true);
  await expect(basketSummary(page)).toHaveText("I korgen 1");
});

test("BR-7-B svep åt höger bockar av, och Ångra lägger tillbaka varan", async ({ page }) => {
  await openWares(page);
  const before = await page.evaluate(() => scrollY);
  await swipe(page, "ris 1 kg", "right", "1 av 4");
  await expect(page.getByText("Ris ligger i korgen", { exact: true })).toBeVisible();
  await expect(basketSummary(page)).toHaveText("I korgen 1");
  await undo(page).click();
  await expect(basket(page)).toHaveText("0 av 4 i korgen");
  await expect(box(page, "ris 1 kg")).not.toBeChecked();
  await expect(undo(page)).toHaveCount(0);
  expect(await page.evaluate(() => scrollY)).toBe(before);

  // The other way in the basket.
  await pressAndSave(page, "ris 1 kg");
  await openBasket(page);
  // From under the field for new wares.
  await row(page, "ris 1 kg").evaluate((each) => each.scrollIntoView({ block: "center" }));
  await swipe(page, "ris 1 kg", "right", "0 av 4");
});

test("BR-7-B en vara som bockas av med tryck går också att ångra", async ({ page }) => {
  await openWares(page);
  await pressAndSave(page, "salt");
  await undo(page).click();
  await expect(box(page, "salt")).not.toBeChecked();
  await expect(basket(page)).toHaveText("0 av 4 i korgen");
});

test("SYN-4-A svep åt vänster lägger varan i Har hemma utan att listan flyttar sig, och Ångra lägger tillbaka den", async ({ page }) => {
  await openWares(page);
  await page.setViewportSize({ width: 390, height: 480 });
  await row(page, "ris 1 kg").scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await swipe(page, "ris 1 kg", "left", "0 av 3");
  await expect(atHome(page)).toHaveText([/^ris 1 kg/u]);
  await expect(page.getByText("Ris finns hemma", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await undo(page).click();
  await expect(basket(page)).toHaveText("0 av 4 i korgen");
  await expect(atHome(page)).toHaveCount(0);
});

test("BR-16-A på en annan lista än Mat finns inget Har hemma att svepa till", async ({ page }) => {
  await openWares(page);
  await page.getByRole("button", { name: "Ny lista" }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("Apoteket");
  await page.getByRole("dialog").getByRole("button", { name: "Skapa lista" }).click();
  await page.getByRole("textbox", { name: "Lägg till en vara" }).fill("plåster");
  await page.keyboard.press("Enter");
  await swipe(page, "plåster", "left", "0 av 1");
  await swipe(page, "plåster", "right", "1 av 1");
});

test("BR-7-B, SYN-4-A, BR-16-A svep utan nät syns direkt och når de andra i hushållet när nätet är tillbaka", async ({ page, context, browser }) => {
  const account = await openWares(page);
  const family = await openListOnAnotherPhone(browser, await createAccountInHouseholdOf(account));
  await expect(basket(family)).toHaveText("0 av 4 i korgen");
  await withoutNetwork(context, async () => {
    await expect(page.getByRole("alert")).toContainText("Du är utan nät.");
    await swipe(page, "salt", "right", "1 av 4");
    await undo(page).click();
    await expect(basket(page)).toHaveText("0 av 4 i korgen");
    await swipe(page, "potatis 2 kg", "right", "1 av 4");
    await swipe(page, "ris 1 kg", "left", "1 av 3");
    await expect(basket(family)).toHaveText("0 av 4 i korgen");
  });
  await expect(basket(family)).toHaveText("1 av 3 i korgen");
  await expect(atHome(family)).toHaveText([/^ris 1 kg/u]);
  await openBasket(family);
  await expect(box(family, "potatis 2 kg")).toBeChecked();
});

test("BR-7-B med tangentbordet hamnar man på den hopfällda korgen när den sista varan är avbockad", async ({ page }) => {
  await openWares(page, ["2 dl ris", "salt"]);
  await box(page, "ris 1 kg").focus();
  await page.keyboard.press("Space");
  await expect(box(page, "salt")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(basketSummary(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(box(page, "salt")).toBeChecked();
});

test("BR-7-B med tangentbordet hamnar nästa vara ovanför rutan med Ångra", async ({ page }) => {
  await openWares(page, ["600 g potatis", "600 g laxfilé", "1 l mjölk", "2 dl ris", "600 g drakfrukt", "salt"]);
  await page.setViewportSize({ width: 390, height: 480 });
  await box(page, "potatis 2 kg").focus();
  for (const next of ["laxfilé 2 × 500 g", "mjölk 1 l", "ris 1 kg", "salt", "drakfrukt 600 g"]) {
    await page.keyboard.press("Space");
    await expect(box(page, next)).toBeFocused();
    await expect(async () => {
      const [shown, toast] = await Promise.all([row(page, next), page.locator(".toast")].map((each) => each.boundingBox()));
      expect(shown!.y + shown!.height).toBeLessThanOrEqual(toast!.y);
    }).toPass({ timeout: 3000 });
  }
});
