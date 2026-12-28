import { expect, type Page, test } from "@playwright/test";
import { drag, putFinger } from "./drag";
import { expectToWorkOnPhones } from "./works-on-phones";

const top = (page: Page) => page.getByRole("dialog").getByRole("heading", { level: 2 });

async function openSheet(page: Page, name: string) {
  await page.goto("styleguide");
  await page.getByRole("button", { name }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // It has come all the way up.
  await expect.poll(() => page.getByRole("dialog").evaluate((sheet) => sheet.getAnimations().length)).toBe(0);
}

const waysToClose: Record<string, (page: Page) => Promise<unknown>> = {
  "knappen Stäng": (page) => page.getByRole("button", { name: "Stäng" }).click(),
  Escape: (page) => page.keyboard.press("Escape"),
  "ett tryck utanför": (page) => page.mouse.click(195, 20),
  "ett drag neråt": (page) => drag(page, top(page), { y: 150 }),
};

for (const [name, close] of Object.entries(waysToClose)) {
  test(`BR-13-A arket stängs med ${name}`, async ({ page }) => {
    await openSheet(page, "Kort ark");
    await close(page);
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("button", { name: "Kort ark" })).toBeFocused();
  });

  test(`BR-13-A ett upptaget ark stängs inte med ${name}`, async ({ page }) => {
    await page.clock.install();
    await openSheet(page, "Upptaget ark");
    await page.getByRole("button", { name: "Spara" }).click();
    // The browser itself closes a dialog on the third Escape.
    for (let attempt = 0; attempt < 3; attempt++) await close(page);
    // Not if it is visible, which it also is on its way out.
    await expect(page.getByRole("dialog")).toHaveJSProperty("open", true);
    await page.clock.runFor(5000);
    await expect(page.getByRole("dialog")).toBeHidden();
  });
}

test("BR-13-A arket följer fingret och går tillbaka efter ett kort drag", async ({ page }) => {
  await openSheet(page, "Kort ark");
  const before = await top(page).boundingBox();
  const finger = await putFinger(page, top(page), { y: 60 });
  expect((await top(page).boundingBox())?.y).toBeCloseTo((before?.y ?? 0) + 60, 0);
  await finger.lift();
  await expect.poll(async () => (await top(page).boundingBox())?.y).toBe(before?.y);
});

test("BR-13-A drag på innehållet skrollar det och flyttar inte arket", async ({ page }) => {
  await openSheet(page, "Långt ark");
  const before = await top(page).boundingBox();
  const rows = page.getByRole("dialog").getByRole("list");
  const start = await rows.boundingBox();
  await drag(page, page.getByRole("button", { name: "Morötter" }), { y: -150 });
  await expect.poll(async () => (await rows.boundingBox())?.y).toBeLessThan((start?.y ?? 0) - 80);
  // Further than back to the first row.
  await drag(page, page.getByRole("button", { name: "Rotselleri" }), { y: 300 });
  await expect.poll(async () => (await rows.boundingBox())?.y).toBe(start?.y);
  await expect(page.getByRole("dialog")).toBeVisible();
  expect((await top(page).boundingBox())?.y).toBe(before?.y);
});

test("BR-13-A ett kort men snabbt drag stänger arket", async ({ page }) => {
  await openSheet(page, "Kort ark");
  await drag(page, top(page), { y: 90, pace: 0 });
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("BR-13-A arket följer inte musen när ingen knapp är nedtryckt", async ({ page }) => {
  await openSheet(page, "Kort ark");
  const before = await top(page).boundingBox();
  const [x, y] = [100, (before?.y ?? 0) + 5];
  await page.mouse.move(x, y);
  await page.mouse.down();
  // Out of the sheet's top before it is a drag, and lifted there.
  await page.mouse.move(x, y + 300);
  await page.mouse.up();
  await page.mouse.move(x, y);
  await page.mouse.move(x, y + 20);
  expect((await top(page).boundingBox())?.y).toBe(before?.y);
});

for (const name of ["Kort ark", "Långt ark"]) {
  test(`BR-13-B ${name} fungerar på små mobiler`, async ({ page }) => {
    await openSheet(page, name);
    await expectToWorkOnPhones(page);
  });
}

test("BR-13-A arket ser ut som senast godkända skärmbild", async ({ page }) => {
  await openSheet(page, "Långt ark");
  await expect(page).toHaveScreenshot("sheet.png");
});
