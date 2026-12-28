import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { type Account, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { addStore } from "./add-store";
import { chooseRecipe } from "./choose-recipe";
import { openSum, sheet } from "./list-sheets";
import { monday, openList } from "./open-list";

const top = (page: Page) => page.getByRole("banner");
const field = (page: Page) => page.getByRole("textbox", { name: "Lägg till en vara" });
const dock = (page: Page) => page.getByRole("navigation", { name: "Flikar" });
const toast = (page: Page) => page.locator(".toast");
const saving = (page: Page) => top(page).getByText(/^Ni sparar/);
const boxOf = async (part: Locator) => (await part.boundingBox())!;

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

async function openEmptyList(page: Page) {
  await signIn(page, await createAccountWithHousehold());
  await openTab(page, "Lista");
  await expect(field(page)).toBeVisible();
}

const wares = ["2 kg potatis", "600 g laxfilé", "1 l mjölk"];
type Prices = readonly [potatoes: number, salmon: number, milk?: number];
async function addStoreWith(account: Account, name: string, [potatoes, salmon, milk]: Prices) {
  await addStore(account, { chain: "ica", name }, [
    { ware: "potatis", size: [1, "kg"], price: potatoes },
    { ware: "laxfilé", size: [600, "g"], price: salmon },
    ...(milk ? [{ ware: "mjölk", size: [1, "l"], price: milk } as const] : []),
  ]);
}
async function openWithStores(page: Page, stores: Record<string, Prices>, shown: string) {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", wares);
  for (const [name, prices] of Object.entries(stores)) await addStoreWith(account, name, prices);
  await openList(page, account, shown);
  return account;
}

test("BR-16-A fältet ligger ovanför dockan, och flera varor går att skriva i följd utan att fokus lämnar det", async ({ page }) => {
  await openEmptyList(page);
  const input = await boxOf(field(page));
  expect(input.y + input.height).toBeLessThanOrEqual((await boxOf(dock(page))).y);
  expect(input.y).toBeGreaterThan(844 / 2);
  // "done" would tell the phone to close the keyboard.
  await expect(field(page)).toHaveAttribute("enterkeyhint", "enter");
  await field(page).tap();
  for (const ware of ["kaffe", "tvål", "blöjor"]) {
    await page.keyboard.type(ware);
    await page.keyboard.press("Enter");
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveValue("");
  }
  await expect(page.getByRole("checkbox")).toHaveCount(3);
});

test("BR-16-A meddelandet ligger ovanför fältet och flyttar det inte, och högst två ytor är suddiga", async ({ page }) => {
  await openEmptyList(page);
  const before = await boxOf(field(page));
  await field(page).fill("kaffe");
  await field(page).press("Enter");
  await expect(toast(page)).toHaveText("kaffe ligger på listan");
  await field(page).blur();
  await expect(dock(page)).toBeVisible();
  // It springs up from below.
  await expect(async () => {
    const { y, height } = await boxOf(toast(page));
    expect(y + height).toBeLessThanOrEqual(before.y);
  }).toPass({ timeout: 3000 });
  expect((await boxOf(field(page))).y).toBe(before.y);
  const blurred = await page.evaluate(() => [...document.querySelectorAll("body *")].filter((part) => part.checkVisibility() && getComputedStyle(part).backdropFilter !== "none").length);
  expect(blurred).toBeLessThanOrEqual(2);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("BR-16-A det sista på listan går att skrolla fram ovanför fältet", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", wares);
  await openList(page, account);
  await page.setViewportSize({ width: 390, height: 500 });
  const about = page.getByRole("contentinfo").getByText("ca är vårt uppskattade pris.");
  // The page grows while the prices are fetched.
  await expect(async () => {
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const { y, height } = await boxOf(about);
    expect(y + height).toBeLessThanOrEqual((await boxOf(field(page))).y);
  }).toPass({ timeout: 5000 });
});

test("BR-7-C, BR-6-A ett märke visar vad ni sparar mot den näst billigaste butiken, och jämförelsen öppnas med ett tryck", async ({ page }) => {
  // 22 + 89 + 14, 26 + 99 + 15 and 30 + 119 + 16.
  await openWithStores(page, { "ICA Ett": [11, 89, 14], "ICA Två": [13, 99, 15], "ICA Tre": [15, 119, 16] }, "ICA Ett");
  await expect(top(page)).toHaveText("ICA Ett Jämför 125 kr Ni sparar 15 kr");
  await saving(page).click({ force: true });
  await expect(sheet(page, "Hela listan i era butiker")).toBeVisible();
  // With a store that costs more there is nothing saved.
  await sheet(page).getByRole("button", { name: /^ICA Två/ }).click();
  await expect(top(page)).toContainText("140 kr");
  await expect(saving(page)).toHaveCount(0);
});

test("BR-7-C, BR-6-C med uppskattade priser i någon av summorna står det ca", async ({ page }) => {
  // The milk is 15 kr in our own estimate.
  const account = await openWithStores(page, { "ICA Ett": [11, 89, 14], "ICA Två": [13, 99] }, "ICA Ett");
  await expect(saving(page)).toHaveText("Ni sparar ca 15 kr");
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "potatis", size: [1, "kg"], price: 1 }, { ware: "laxfilé", size: [600, "g"], price: 89 }]);
  await page.reload();
  await expect(top(page)).toContainText("Lidl Exempel");
  await expect(saving(page)).toHaveText("Ni sparar ca 19 kr");
});

test("BR-7-C utan en säker jämförelse finns inget märke", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", wares);
  await addStoreWith(account, "ICA Ett", [11, 89, 14]);
  await addStore(account, { chain: "lidl", name: "Lidl Osäker" }, []);
  await openList(page, account, "ICA Ett");
  await expect(await openSum(page)).toContainText("Skillnaden är osäker.");
  await expect(saving(page)).toHaveCount(0);
});

test("BR-7-B priserna slutar på samma linje, också de uppskattade, och har siffror med samma bredd", async ({ page }) => {
  await openWithStores(page, { "ICA Ett": [11, 89], "ICA Två": [13, 99] }, "ICA Ett");
  const prices = page.getByRole("main").getByRole("listitem").getByText(/kr$/);
  await expect(prices).toHaveText(["22 kr", "89 kr", "ca 15 kr"]);
  const ends = await prices.evaluateAll((texts) =>
    texts.map((text) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      return Math.round(range.getBoundingClientRect().right);
    }),
  );
  expect(new Set(ends).size).toBe(1);
  for (const price of await prices.all()) await expect(price).toHaveCSS("font-variant-numeric", "tabular-nums");
});

for (const width of [390, 375, 360]) {
  test(`BR-13-A toppen, fältet och arken håller i ${width} px, utan axe-fel`, async ({ page }) => {
    await openWithStores(page, { "ICA Supermarket Exempelköpingsvägen": [11, 1149, 14], "ICA Två": [13, 1399, 15] }, "ICA Supermarket Exempelköpingsvägen");
    await page.setViewportSize({ width, height: 844 });
    const expectToFit = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    };
    await expect(saving(page)).toBeVisible();
    await expectToFit();
    await openSum(page);
    await expectToFit();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Ny lista" }).click();
    await expect(sheet(page, "Ny lista")).toBeVisible();
    await expectToFit();
  });
}
