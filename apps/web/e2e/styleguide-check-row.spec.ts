import { expect, type Page, test } from "@playwright/test";
import { drag, putFinger } from "./drag";

const tomatoes = "Körsbärstomater på kvist, 250 g";
const row = (page: Page, name = tomatoes) => page.getByRole("listitem").filter({ hasText: name });
const box = (page: Page) => page.getByRole("checkbox", { name: tomatoes });

test.beforeEach(async ({ page }) => {
  await page.goto("styleguide");
  await row(page).scrollIntoViewIfNeeded();
});

test("BR-7-B svep åt höger bockar av varan, och ett till ångrar", async ({ page }) => {
  await drag(page, row(page), { x: 130 });
  await expect(box(page)).toBeChecked();
  await drag(page, row(page), { x: 130 });
  await expect(box(page)).not.toBeChecked();
});

test("BR-7-B svep åt vänster lägger varan i Har hemma, och det går att ångra", async ({ page }) => {
  await drag(page, row(page), { x: -130 });
  await expect(row(page)).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: tomatoes })).toBeVisible();
  await page.getByRole("button", { name: "Ångra", exact: true }).click();
  await expect(row(page)).toBeVisible();
});

test("BR-7-B allt som går att svepa går att göra med knapp", async ({ page }) => {
  await box(page).check();
  await expect(box(page)).toBeChecked();
  await page.getByRole("button", { name: `Mer om ${tomatoes}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Har hemma" }).click();
  await expect(row(page)).toBeHidden();
});

test("BR-7-B ett kort svep gör ingenting", async ({ page }) => {
  const before = await box(page).boundingBox();
  const finger = await putFinger(page, row(page), { x: 60 });
  expect((await box(page).boundingBox())?.x).toBeCloseTo((before?.x ?? 0) + 60, 0);
  await finger.lift();
  await expect.poll(async () => (await box(page).boundingBox())?.x).toBe(before?.x);
  await expect(box(page)).not.toBeChecked();
});

for (const [edge, fromX, x] of [["vänstra", 28, 130], ["högra", 362, -130]] as const) {
  test(`BR-7-B svep från ${edge} skärmkanten lämnas till Androids bakåtgest`, async ({ page }) => {
    await drag(page, row(page), { fromX, x });
    await expect(row(page)).toBeVisible();
    await expect(box(page)).not.toBeChecked();
  });
}

test("BR-7-B lodrät skroll som börjar på en rad ger inget svep, även om fingret sedan går åt sidan", async ({ page }) => {
  const before = await box(page).boundingBox();
  const finger = await putFinger(page, row(page), { x: 100, y: -160 });
  const during = await box(page).boundingBox();
  expect(during?.x).toBe(before?.x);
  expect(during?.y).toBeLessThan((before?.y ?? 0) - 80);
  await finger.lift();
  await expect(box(page)).not.toBeChecked();
});

test("BR-7-B raden byter läge utan rörelse när mobilen har minskad rörelse", async ({ page }) => {
  const front = row(page).locator(".check-row-front");
  await expect(front).toHaveCSS("transition-duration", "0.38s");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(front).toHaveCSS("transition-duration", "0s");
  await expect(row(page).locator(".check-row-box svg")).toHaveCSS("transition-duration", "0s");
});
