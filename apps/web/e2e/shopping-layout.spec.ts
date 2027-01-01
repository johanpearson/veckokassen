import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { createAccountWithHousehold } from "./accounts";
import { addStore } from "./add-store";
import { chooseRecipe } from "./choose-recipe";
import { monday, openList } from "./open-list";
import { showWholePage } from "./whole-page";

const widths = [390, 360];
const total = (page: Page) => page.getByRole("banner").getByText("ca 1 306 kr", { exact: true });
const rows = (page: Page) => page.getByRole("main").getByRole("listitem");

/** The middle of the first line, which is 22px high. */
const middleOfLine = async (text: Locator) => ((await text.boundingBox())?.y ?? 0) + 11;
const middle = async (target: Locator) => {
  const { y = 0, height = 0 } = (await target.boundingBox()) ?? {};
  return y + height / 2;
};

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(monday);
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g laxfilé", "600 g fläskfilé", "500 g kidneybönor i chilisås med rökt paprika", "1 l mjölk"]);
  const beans = { ware: "kidneybönor i chilisås med rökt paprika", size: [500, "g"], price: 32 } as const;
  await addStore(account, { chain: "ica", name: "ICA Supermarket Exempelköpingsvägen" }, [
    { ware: "laxfilé", size: [600, "g"], price: 1149, more: { name: "Laxfilé Naturell", offerPrice: 1149, normalPrice: 1299 } },
    { ware: "fläskfilé", size: [600, "g"], price: 110 },
    beans,
  ]);
  await addStore(account, { chain: "citygross", name: "City Gross Exempelstadens Handelsområde" }, [{ ware: "laxfilé", size: [600, "g"], price: 1499 }, { ware: "fläskfilé", size: [600, "g"], price: 120 }, beans]);
  await openList(page, account, "ICA Supermarket Exempelköpingsvägen");
  await expect(total(page)).toBeVisible();
});

test("BR-13-A menyn står i linje med namnet och kryssrutan, även när namnet tar två rader eller har en prislapp", async ({ page }) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 });
    const lineHeight = 22;
    expect((await rows(page).filter({ hasText: "kidneybönor" }).locator(".check-row-name").boundingBox())?.height).toBeGreaterThanOrEqual(2 * lineHeight - 1);
    for (const row of await rows(page).all()) {
      const line = await middleOfLine(row.locator(".check-row-name"));
      expect(Math.abs((await middle(row.getByRole("button"))) - line)).toBeLessThan(2);
      expect(Math.abs((await middle(row.getByRole("checkbox"))) - line)).toBeLessThan(2);
    }
  }
});

test("BR-13-A priserna slutar på samma ställe i alla rader, och mängden står hel bredvid priset", async ({ page }) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 });
    const ends = new Set<number>();
    for (const row of await rows(page).filter({ has: page.locator(".kronor") }).all()) {
      const [price, amount] = [await row.locator(".kronor").boundingBox(), await row.locator(".check-row-quantity").boundingBox()];
      ends.add(Math.round((price?.x ?? 0) + (price?.width ?? 0)));
      expect(Math.abs((price?.y ?? 0) - (amount?.y ?? 99))).toBeLessThan(6);
      expect(amount?.height).toBeLessThan(30);
    }
    expect(ends.size).toBe(1);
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
    // On one line.
    expect((await total(page).boundingBox())?.height).toBeLessThan(60);
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await showWholePage(page);
    await expect(page).toHaveScreenshot(`long-names-${width}.png`);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
