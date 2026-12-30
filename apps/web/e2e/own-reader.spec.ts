import { readdirSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { camera, card, stop } from "./camera-sheet";
import { drawsSalmon, seesSalmon } from "./camera-with-barcode";
import { openTab } from "./accounts";
import { monday } from "./open-list";
import { readsBarcodes } from "./reads-barcodes";
import { basket, openListWithSalmon, salmon } from "./salmon-list";
import { scan, scanButton } from "./scan";
import { sheet } from "./list-sheets";

const readerFile = /own-reader|zxing/;
const askedFor = (page: Page) => {
  const urls: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  return urls;
};

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

test("BR-17-A, BR-17-D saknar webbläsaren en läsare läser appens egen koden, och den hämtas från appens adress först när någon skannar", async ({ page }) => {
  await seesSalmon(page);
  const urls = askedFor(page);
  await openListWithSalmon(page);
  await expect(scanButton(page)).toBeVisible();
  expect(urls.filter((url) => readerFile.test(url))).toEqual([]);
  await scanButton(page).click();
  await expect(card(page)).toHaveText("Laxfilé 89 kr Ligger i korgen");
  await expect(basket(page)).toHaveText("1 av 2 i korgen");
  const files = urls.filter((url) => readerFile.test(url));
  expect(files.length).toBeGreaterThan(0);
  for (const url of files) expect(url).toContain("http://localhost:4173/veckokassen/assets/");
});

test("BR-17-A appens läsare fungerar utan nät när den har hämtats en gång, även när det var appens första besök", async ({ page, context }) => {
  await seesSalmon(page);
  await openListWithSalmon(page);
  expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
  await scanButton(page).click();
  await expect(card(page)).toContainText("Laxfilé");
  await expect.poll(() => page.evaluate(async () => (await (await caches.open("veckokassen-reader")).keys()).length)).toBe(2);
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await page.close();
  await context.setOffline(true);
  const offline = await context.newPage();
  await offline.clock.setFixedTime(monday);
  await seesSalmon(offline);
  await offline.goto("");
  await openTab(offline, "Lista");
  await scanButton(offline).click();
  await expect(card(offline)).toContainText("Laxfilé");
});

test("BR-17-D kan webbläsarens läsare inte läsa varors koder används appens", async ({ page }) => {
  await readsBarcodes(page, { formats: ["qr_code"] });
  const urls = askedFor(page);
  await openListWithSalmon(page);
  await scanButton(page).click();
  await expect.poll(() => urls.filter((url) => readerFile.test(url)).length).toBeGreaterThan(0);
});

test("BR-17-D har webbläsaren en läsare används den, och appens hämtas inte", async ({ page }) => {
  await readsBarcodes(page);
  const urls = askedFor(page);
  await openListWithSalmon(page);
  await scan(page, salmon);
  await expect(card(page)).toHaveText("Laxfilé 89 kr Ligger i korgen");
  await stop(page);
  expect(urls.filter((url) => readerFile.test(url))).toEqual([]);
});

test("BR-17-D går läsaren inte att hämta säger appen det, och det går att försöka igen", async ({ page, context }) => {
  await seesSalmon(page);
  await openListWithSalmon(page);
  await context.route(/zxing/, (route) => route.abort());
  await scanButton(page).click();
  const missing = sheet(page, "Skanningen gick inte att hämta");
  await expect(missing).toContainText("Kontrollera nätet");
  await expect(camera(page)).toHaveCount(0);
  await context.unrouteAll();
  await missing.getByRole("button", { name: "Försök igen" }).click();
  await expect(card(page)).toHaveText("Laxfilé 89 kr Ligger i korgen");
  await stop(page);
  await page.getByRole("checkbox", { name: /^ris/i }).click();
  await expect(basket(page)).toHaveText("2 av 2 i korgen");
});

// WebKit on Linux gives no pictures from a camera that is not real, so this only tries the reader.
test("BR-17-D appens läsare startar och läser en kod även i Safaris motor", { tag: "@webkit" }, async ({ page }) => {
  await drawsSalmon(page);
  await page.goto("");
  const file = readdirSync("dist/assets").find((name) => name.startsWith("own-reader-"));
  const read = await page.evaluate(async (address) => {
    const { ownReader } = await import(address);
    const { drawSalmon } = globalThis as unknown as { drawSalmon: () => HTMLCanvasElement };
    return (await (await ownReader({ formats: ["ean_13"] })).detect(drawSalmon())).map(({ rawValue }: { rawValue: string }) => rawValue);
  }, `/veckokassen/assets/${file}`);
  expect(read).toEqual([salmon]);
});
