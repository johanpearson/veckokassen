import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { createAccountWithHousehold } from "./accounts";
import { addStore } from "./add-store";
import { chooseRecipe } from "./choose-recipe";
import { newYearsDay, openList } from "./open-list";
import { showWholePage } from "./whole-page";

const widths = [390, 360];
const total = (page: Page) => page.getByRole("banner").getByText("1 306 kr", { exact: true });
const estimated = (page: Page) => page.locator(".shopping-total span").last();
const rows = (page: Page) => page.getByRole("main").getByRole("listitem");

/** What the first line of the text stands on. */
const baseline = (text: Locator) =>
  text.evaluate((element) => {
    const mark = document.createElement("span");
    mark.style.display = "inline-block";
    element.prepend(mark);
    const { bottom } = mark.getBoundingClientRect();
    mark.remove();
    return bottom;
  });
/** Where the letters are, not the box around them. */
const letters = (text: Locator) =>
  text.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const lines = [...range.getClientRects()];
    return { left: lines.map(({ left }) => left), top: lines[0]?.top };
  });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(newYearsDay);
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g laxfilé", "600 g fläskfilé", "500 g kidneybönor i chilisås med rökt paprika", "1 l mjölk"]);
  const beans = { ware: "kidneybönor i chilisås med rökt paprika", size: [500, "g"], price: 32 } as const;
  await addStore(account, { chain: "ica", name: "ICA Supermarket Exempelköpingsvägen" }, [
    { ware: "laxfilé", size: [600, "g"], price: 1149, more: { name: "Laxfilé Naturell", offerPrice: 1149, normalPrice: 1299 } },
    { ware: "fläskfilé", size: [600, "g"], price: 110 },
    beans,
  ]);
  await addStore(account, { chain: "citygross", name: "City Gross Exempelstadens Handelsområde" }, [{ ware: "laxfilé", size: [600, "g"], price: 1499 }, { ware: "fläskfilé", size: [600, "g"], price: 120 }, beans]);
  await openList(page, account, "Handla på ICA Supermarket Exempelköpingsvägen");
  await expect(total(page)).toBeVisible();
});

test("BR-13-A texten om uppskattade priser får en egen vänsterställd rad när den inte får plats bredvid summan", async ({ page }) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 });
    const sum = await total(page).boundingBox();
    const { left, top } = await letters(estimated(page));
    expect(left).toEqual([sum?.x]);
    expect(top).toBeGreaterThanOrEqual((sum?.y ?? 0) + (sum?.height ?? 0));
  }
});

test("BR-13-A Hemma står i linje med priset, även när namnet tar två rader eller har en prislapp", async ({ page }) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 });
    const lineHeight = 24;
    expect((await rows(page).filter({ hasText: "kidneybönor" }).locator("label span").boundingBox())?.height).toBeGreaterThanOrEqual(2 * lineHeight - 1);
    for (const row of await rows(page).all()) {
      const price = await baseline(row.locator("strong"));
      expect(Math.abs((await baseline(row.getByRole("button"))) - price)).toBeLessThan(0.5);
      expect(Math.abs((await baseline(row.locator("label span"))) - price)).toBeLessThan(0.5);
    }
  }
});

test("BR-13-A förklaringen av priserna ligger sist och täcker inte varorna", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  const about = page.getByRole("contentinfo");
  await expect(about).toContainText("ca är vårt uppskattade pris.");
  await expect(about).not.toBeInViewport();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(about).toBeInViewport({ ratio: 1 });
});

for (const width of widths) {
  test(`BR-13-A långa butiksnamn, en summa över 1 000 kr och extrapris håller i ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await showWholePage(page);
    await expect(page).toHaveScreenshot(`long-names-${width}.png`);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
