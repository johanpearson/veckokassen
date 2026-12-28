import { expect, type Locator, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, openTab, signIn, tabs } from "./accounts";
import { writeOwn } from "./add-recipe";
import { chooseRecipe } from "./choose-recipe";
import { drag } from "./drag";
import { openMenu, sheet } from "./list-sheets";
import { monday, title } from "./open-list";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const mainScreens = ["Hem", "Recept", "Lista", "Hushåll"] as const;
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const topOf = async (target: Locator) => (await target.boundingBox())?.y ?? 0;
const bottomOf = (target: Locator) => target.evaluate((element) => element.getBoundingClientRect().bottom);
const toast = (page: Page) => page.locator(".toast");

/** A week with one dinner today. */
async function start(page: Page) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Ugnslax med dill och potatis", ["600 g laxfilé", "800 g potatis", "1 st citron"]);
  await signIn(page, account, "");
  await expect(title(page)).toHaveText("Ugnslax med dill och potatis");
}

/** The highest and the lowest viewport of a phone, with and without the keyboard. */
const openKeyboard = (page: Page) => page.setViewportSize({ width: 390, height: 500 });
const closeKeyboard = (page: Page) => page.setViewportSize({ width: 390, height: 844 });

test("BR-13-A sidhuvudet på varje huvudskärm saknar färgfält", async ({ page }) => {
  await start(page);
  for (const tab of mainScreens) {
    await openTab(page, tab);
    await expect(tabs(page).locator("[aria-current]")).toHaveText(tab);
    await expect(page.getByRole("banner")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
});

test("BR-14-A dockan syns hel på varje huvudskärm och skymmer inte det sista innehållet", async ({ page }) => {
  await start(page);
  for (const tab of mainScreens) {
    await openTab(page, tab);
    await expect(tabs(page).getByRole("link")).toHaveText([...mainScreens]);
    await expect(tabs(page)).toBeInViewport({ ratio: 1 });
    // Again until everything is loaded, since the page grows then.
    await expect(async () => {
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      expect(await bottomOf(page.getByRole("main"))).toBeLessThanOrEqual(await topOf(tabs(page)));
    }).toPass({ timeout: 5000 });
  }
});

for (const width of [360, 375]) {
  test(`BR-13-A inget sticker ut på huvudskärmarna i ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await start(page);
    for (const tab of mainScreens) {
      await openTab(page, tab);
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
}

test("BR-14-A dockan skymmer inte det som får fokus", async ({ page }) => {
  await start(page);
  await openTab(page, "Hushåll");
  await page.setViewportSize({ width: 390, height: 400 });
  const targets = page.getByRole("main").locator("a:visible, button:visible");
  await expect(page.getByRole("button", { name: "Byt namn på hushållet" })).toBeVisible();
  for (const target of await targets.all()) {
    await target.focus();
    expect(await bottomOf(target)).toBeLessThanOrEqual(await topOf(tabs(page)));
  }
});

test("BR-14-A sidan ligger still när en länk i dockan eller i raden ovanför får fokus", async ({ page }) => {
  await start(page);
  const expectToStay = async (link: Locator) => {
    await expect(link).toBeVisible();
    await page.waitForLoadState("networkidle");
    await link.focus();
    await link.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  };
  await openTab(page, "Hushåll");
  await expectToStay(tabs(page).getByRole("link", { name: "Lista" }));
  await page.goto("vecka-2020-W53");
  await expectToStay(page.getByRole("link", { name: "Till inköpslistan" }));
  await openTab(page, "Recept");
  await expectToStay(page.getByRole("button", { name: "Lägg till recept" }));
});

test("BR-14-A dockan döljs när ett textfält har fokus, utan att något flyttar sig, och inte för en kryssruta", async ({ page }) => {
  await start(page);
  await openTab(page, "Lista");
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  const field = page.getByRole("textbox", { name: "Lägg till en vara" });
  await field.focus();
  await expect(page.locator(".dock")).toBeHidden();
  expect(await height()).toBe(before);
  await page.getByRole("checkbox").first().focus();
  await expect(page.locator(".dock")).toBeVisible();
});

test("BR-14-A dockan kommer tillbaka när tangentbordet stängs, fast fältet har kvar fokus i Android", async ({ page }) => {
  await start(page);
  await openTab(page, "Lista");
  const field = page.getByRole("textbox", { name: "Lägg till en vara" });
  await field.fill("mjölk");
  // A keyboard is up for seconds. Here it is so quick that the browser can join all the sizes into one event, so wait until the page has been told.
  const told = await page.evaluateHandle(() => {
    const latest = { height: 0 };
    addEventListener("resize", () => (latest.height = innerHeight));
    return latest;
  });
  await openKeyboard(page);
  // The row with suggestions above the keys comes and goes.
  await page.setViewportSize({ width: 390, height: 545 });
  await page.waitForFunction(({ height }) => height === 545, told);
  await expect(field).toBeFocused();
  await expect(page.locator(".dock")).toBeHidden();
  await closeKeyboard(page);
  await expect(page.locator(".dock")).toBeVisible();
  await expect(field).toHaveValue("mjölk");
});

test("BR-14-A sidan krymper när tangentbordet kommer upp", async ({ page }) => {
  await page.goto("");
  await expect(page.locator("meta[name=viewport]")).toHaveAttribute("content", /interactive-widget=resizes-content/);
});

test("BR-13-A en fråga är ett ark som går att dra ner, och då händer inget", async ({ page }) => {
  await start(page);
  await openTab(page, "Recept");
  await writeOwn(page);
  await page.getByLabel("Titel").fill("Halvklar");
  await page.getByRole("link", { name: "Avbryt" }).click();
  const question = page.getByRole("dialog", { name: "Lämna utan att spara?" });
  await expect(question).toHaveAccessibleDescription(/.+/);
  await expect.poll(() => question.evaluate((dialog) => dialog.getAnimations().length)).toBe(0);
  await drag(page, question.getByRole("heading"), { y: 150 });
  await expect(question).toBeHidden();
  await expect(page.getByLabel("Titel")).toHaveValue("Halvklar");
});

test("BR-13-A menyn för en vara och Rätta priset är samma sorts ark, som går att dra ner", async ({ page }) => {
  await start(page);
  await openTab(page, "Lista");
  const correcting = sheet(page, "Rätta priset på laxfilé");
  const menu = await openMenu(page, "laxfilé");
  await menu.getByRole("button", { name: /^Rätta priset/ }).click();
  for (const dialog of [correcting, menu]) {
    if (dialog === menu) await openMenu(page, "laxfilé");
    await expect(dialog).toHaveClass(/surface-glass/);
    await expect.poll(() => dialog.evaluate((each) => each.getAnimations().length)).toBe(0);
    await drag(page, dialog.getByRole("heading").first(), { y: 150 });
    await expect(dialog).toBeHidden();
  }
});

test("BR-13-A ett ark på väg ner tar inte emot tryck", async ({ page }) => {
  await start(page);
  await openTab(page, "Lista");
  const menu = await openMenu(page, "laxfilé");
  await expect(menu).toHaveCSS("pointer-events", "auto");
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog:not([open])").first()).toHaveCSS("pointer-events", "none");
});

test("BR-16-E, BR-13-A en borttagen vara visas som toast ovanför dockan, som tar ingen höjd, och går att ångra", async ({ page }) => {
  await start(page);
  await openTab(page, "Lista");
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await (await openMenu(page, "citron")).getByRole("button", { name: /^Har hemma/ }).click();
  await expect(toast(page).getByRole("button", { name: "Ångra" })).toBeVisible();
  await expect.poll(() => bottomOf(toast(page))).toBeLessThanOrEqual(await topOf(tabs(page)));
  // The ware has moved from one part of the list to another, which has a heading.
  expect(Math.abs((await height()) - before)).toBeLessThan(150);
  await press(page, "Ångra");
  await expect(toast(page)).toHaveText("");
  await expect(page.getByRole("checkbox", { name: /^citron/i })).toBeVisible();
});

test("BR-2-E Ångra för en rensad vecka ligger kvar längre än andra toaster, ovanför raden med valda recept", async ({ page }) => {
  await page.clock.install({ time: monday });
  await start(page);
  await page.goto("vecka-2020-W53");
  await press(page, "Rensa veckan");
  await expect(toast(page)).toContainText("Veckan är rensad");
  await page.clock.runFor(60_000);
  await expect(toast(page).getByRole("button", { name: "Ångra" })).toBeVisible();
  await expect.poll(() => bottomOf(toast(page))).toBeLessThanOrEqual(await topOf(page.getByRole("contentinfo")));
  await press(page, "Stäng meddelandet");
  await expect(toast(page)).toHaveText("");
  // It is still a cleared week, which is not filled with suggestions.
  await page.clock.runFor(2000);
  await expect(page.getByRole("contentinfo").getByRole("status")).toHaveText("0 av 7 valda");
});
