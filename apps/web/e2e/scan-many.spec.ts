import { expect, type Page, test } from "@playwright/test";
import { callSupabase } from "./accounts";
import { sheet } from "./list-sheets";
import { monday } from "./open-list";
import { readsBarcodes } from "./reads-barcodes";
import { remember } from "./remember-code";
import { camera, card, stop } from "./camera-sheet";
import { camerasOn } from "./cameras-on";
import { codes, get } from "./known-codes";
import { basket, crispbread, openListWithSalmon, salmon } from "./salmon-list";
import { scan, show } from "./scan";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

test("BR-17-A flera varor skannas i följd, och en kod som ligger kvar räknas en gång", async ({ page }) => {
  await readsBarcodes(page);
  const account = await openListWithSalmon(page);
  await remember(account, { code: crispbread, ware: "ris" });
  await page.reload();
  await page.waitForFunction((code) => localStorage.getItem("veckokassen-list")?.includes(code), crispbread);
  await scan(page, salmon);
  await expect(card(page)).toContainText("Laxfilé");
  // Read a few times more meanwhile.
  await page.waitForTimeout(600);
  await expect(card(page)).toHaveText("Laxfilé 89 kr Ligger i korgen");
  await show(page, crispbread);
  await expect(card(page)).toHaveText(/^Ris ca \d+\skr Ligger i korgen$/);
  await expect(basket(page)).toHaveText("2 av 2 i korgen");
  expect(await camerasOn(page)).toEqual([true]);
});

test("BR-17-A den senaste varan ångras från kortet, och koden är fortfarande rätt", async ({ page }) => {
  await readsBarcodes(page);
  const account = await openListWithSalmon(page);
  await scan(page, salmon);
  await camera(page).getByRole("button", { name: "Ångra" }).click();
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
  await expect(card(page)).toHaveText("Varan bockas av när koden har lästs.");
  await expect(card(page)).toBeFocused();
  // Still in front of the camera.
  await page.waitForTimeout(600);
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
  expect(await camerasOn(page)).toEqual([true]);
  expect(await codes(account)).toEqual([]);
});

test("BR-17-A den senaste varan går att ångra även när koden läses igen, men inte när skanningen har öppnats på nytt", async ({ page }) => {
  await readsBarcodes(page);
  await openListWithSalmon(page);
  await scan(page, salmon);
  await expect(card(page)).toContainText("Laxfilé");
  await show(page);
  // Longer than a code is remembered.
  await page.waitForTimeout(2500);
  await show(page, salmon);
  await page.waitForTimeout(600);
  await camera(page).getByRole("button", { name: "Ångra" }).click();
  await expect(basket(page)).toHaveText("0 av 2 i korgen");
  await show(page, crispbread);
  await sheet(page, "Vilken vara är det?").getByRole("button", { name: /^Ris/ }).click();
  await expect(card(page)).toContainText("Ris");
  await stop(page);
  await scan(page, "");
  await expect(card(page)).toHaveText("Varan bockas av när koden har lästs.");
});

test("BR-17-A skanningen tar bort meddelandet om den förra ändringen på listan", async ({ page }) => {
  await readsBarcodes(page);
  await openListWithSalmon(page);
  await page.getByRole("checkbox", { name: /^laxfilé/i }).click();
  await expect(page.getByRole("button", { name: "Ångra" })).toBeVisible();
  await scan(page, "");
  await stop(page);
  await expect(page.getByRole("button", { name: "Ångra" })).toHaveCount(0);
});

test("BR-17 startar inte kameran går det att försöka igen från samma ark", async ({ page }) => {
  await readsBarcodes(page, { cameraError: "NotReadableError" });
  await openListWithSalmon(page);
  await scan(page, "");
  const broken = sheet(page, "Kameran startade inte");
  await expect(broken).toBeVisible();
  // The other app that used it has been closed.
  await page.evaluate(() => void Object.assign(navigator.mediaDevices, { getUserMedia: async () => document.createElement("canvas").captureStream() }));
  await broken.getByRole("button", { name: "Försök igen" }).click();
  await expect(camera(page)).toBeVisible();
});

test("BR-17-A lägger någon annan tillbaka varan försvinner den från kortet", async ({ page }) => {
  await readsBarcodes(page);
  const account = await openListWithSalmon(page);
  await scan(page, salmon);
  await expect.poll(() => get(account, "checked_items?select=item")).toHaveLength(1);
  await expect(card(page)).toContainText("Laxfilé");
  await callSupabase("/rest/v1/checked_items?item=not.is.null", { method: "DELETE" }, account.token);
  await expect(card(page)).toHaveText("Varan bockas av när koden har lästs.");
});

const ways = {
  knappen: stop,
  "ett tryck utanför": (page: Page) => page.mouse.click(195, 20),
  "ett drag nedåt": async (page: Page) => {
    await page.mouse.move(195, await camera(page).evaluate((shown) => shown.getBoundingClientRect().top + 20));
    await page.mouse.down();
    await page.mouse.move(195, 820, { steps: 5 });
    await page.mouse.up();
  },
};
for (const [way, close] of Object.entries(ways)) {
  test(`BR-17 kameran stängs av med ${way} även när något har skannats`, async ({ page }) => {
    await readsBarcodes(page);
    await openListWithSalmon(page);
    await scan(page, salmon);
    await expect(card(page)).toContainText("Laxfilé");
    // Dragged where it is, not on its way up.
    await camera(page).evaluate((shown) => Promise.all(shown.getAnimations().map(({ finished }) => finished)));
    await close(page);
    await expect(camera(page)).toHaveCount(0);
    expect(await camerasOn(page)).toEqual([false]);
  });
}
