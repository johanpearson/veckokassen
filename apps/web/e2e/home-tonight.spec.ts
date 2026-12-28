import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { pressAndSave } from "./check-item";
import { chooseRecipe } from "./choose-recipe";
import { openMenu } from "./list-sheets";
import { title } from "./open-list";

const wednesday = new Date(2020, 11, 30, 12);
const saturday = new Date(2021, 0, 2, 12);
test.beforeEach(({ page }) => page.clock.setFixedTime(wednesday));

const tonight = (page: Page) => page.getByRole("banner").getByRole("link", { name: /till i kväll$/ });
const carousel = (page: Page) => page.getByRole("region", { name: "Resten av veckan" });
const cards = (page: Page) => carousel(page).getByRole("listitem");
const nextCard = (page: Page) => carousel(page).getByRole("button", { name: "Nästa" });
const left = async (page: Page, card: number) => (await cards(page).nth(card).boundingBox())?.x ?? Number.NaN;

async function createWeek(names = ["Mån", "Tis", "Ugnslax", "Pasta", "Chili"]) {
  const account = await createAccountWithHousehold();
  for (const name of names) await chooseRecipe(account, name, name === "Ugnslax" ? ["600 g laxfilé", "800 g potatis", "1 st citron"] : ["400 g pasta", "1 st citron"]);
  return account;
}
async function openHome(page: Page, account: Account, shown = "Ugnslax") {
  await signIn(page, account, "");
  await expect(title(page)).toHaveText(shown);
  await expect(page.getByRole("link", { name: /kvar att handla$|^Allt är handlat$/ })).toBeVisible();
}

async function expectToFit(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  for (const width of [390, 375, 360]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
}

test("BR-14-B kortet säger hur många av kvällens varor som saknas, utan det som är avbockat eller hemma, och leder till listan", async ({ page }) => {
  await openHome(page, await createWeek());
  await expect(tonight(page)).toHaveText("3 varor saknas till i kväll");
  await expect(page.getByRole("link", { name: /4 varor kvar att handla$/ })).toBeVisible();
  await tonight(page).click();
  await expect(title(page)).toHaveText("Inköpslista");
  await pressAndSave(page, "potatis 2 kg");
  await (await openMenu(page, "citron")).getByRole("button", { name: /^Har hemma/ }).click();
  await openTab(page, "Hem");
  await expect(tonight(page)).toHaveText("1 vara saknas till i kväll");

  await openTab(page, "Lista");
  await page.getByRole("checkbox", { name: /^laxfilé/ }).click();
  await openTab(page, "Hem");
  await expect(tonight(page)).toHaveText("Inget att handla till i kväll");
  await expect(page.getByRole("link", { name: /1 vara kvar att handla$/ })).toBeVisible();
});

test("BR-14-B kvällens kort och början av karusellen syns utan skroll i 390 × 844", async ({ page }) => {
  await openHome(page, await createWeek());
  const dock = (await page.getByRole("navigation", { name: "Flikar" }).boundingBox())!;
  const card = (await cards(page).first().boundingBox())!;
  expect(card.y + card.height).toBeLessThanOrEqual(dock.y);
  // A part of the next one shows that there are more.
  expect(await left(page, 1)).toBeLessThan(390 - 24);
  await expectToFit(page);
});

test("BR-14-B karusellen stannar vid varje dag, och med tangentbordet syns dagen man står på", async ({ page }) => {
  await openHome(page, await createWeek());
  await expect(cards(page)).toHaveText([/^Tor Pasta/, /^Fre Chili/, /^Lör Ingen middag Lägg till en rätt/, /^Sön Ingen middag/]);
  const start = await left(page, 0);
  for (const card of [1, 2]) {
    await nextCard(page).click();
    await expect.poll(async () => Math.abs((await left(page, card)) - start)).toBeLessThan(1);
  }
  await cards(page).first().getByRole("button").focus();
  for (const _ of [1, 2, 3]) await page.keyboard.press("Tab");
  const last = cards(page).last().getByRole("button");
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Middag på söndag" })).toBeVisible();
});

test("BR-14-B med en enda dag kvar fyller kortet bredden, och det finns inget att bläddra till", async ({ page }) => {
  await page.clock.setFixedTime(saturday);
  await openHome(page, await createWeek(["Mån", "Tis"]), "Ingen middag planerad");
  await expect(cards(page)).toHaveText([/^Sön Ingen middag/]);
  await expect(nextCard(page)).toBeHidden();
  expect((await cards(page).first().boundingBox())?.width).toBe(350);
  await expect(tonight(page)).toHaveCount(0);
  await expectToFit(page);
});

test("BR-14-B veckans sista dag håller också på små mobiler, utan axe-fel", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2021, 0, 3, 12));
  await openHome(page, await createWeek(["Mån", "Tis"]), "Ingen middag planerad");
  await expect(page.getByText("I dag är veckans sista dag.")).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
  await expectToFit(page);
});

test("BR-14-B kortet säger inget antal förrän listan är hämtad efter att kvällens rätt har bytts", async ({ page }) => {
  await openHome(page, await createWeek());
  let goOn = () => {};
  const waiting = new Promise<void>((resolve) => (goOn = resolve));
  await page.route("**/rest/v1/recipes*", async (route) => {
    await waiting;
    await route.continue();
  });
  await cards(page).filter({ hasText: "Pasta" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Flytta till en annan dag" }).click();
  await page.getByRole("button", { name: /^Onsdag/ }).click();
  await expect(title(page)).toHaveText("Pasta");
  await expect(page.getByRole("banner").getByRole("link")).toHaveText(["Visa receptet", "Visa inköpslistan"]);
  goOn();
  await expect(tonight(page)).toHaveText("2 varor saknas till i kväll");
});
