import { expect, test } from "@playwright/test";
import { showWholePage } from "./whole-page";
import { expectToWorkOnPhones } from "./works-on-phones";

test("BR-13-A /styleguide visar grunden utan konto och utan Supabase", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (request) => void requested.push(request.url()));
  await page.goto("styleguide");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nya utseendet");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Färger", "Typografi", "Mått", "Rörelse", "Docka", "Ark", "Rader på listan", "Val", "Märken och priser", "Kort och karusell", "Meddelanden", "Glas över tallrikar"]);
  expect(requested.filter((url) => !url.startsWith("http://localhost:4173/") && !url.startsWith("data:"))).toEqual([]);
});

test("BR-13-A /styleguide ser ut som senast godkända skärmbild", async ({ page }) => {
  await page.goto("styleguide");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // The font decides how high the page is.
  await page.evaluate(async () => void (await document.fonts.ready));
  await showWholePage(page);
  await expect(page).toHaveScreenshot("styleguide.png");
});

test("BR-13-B /styleguide fungerar på små mobiler", async ({ page }) => {
  await page.goto("styleguide");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 667 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await expectToWorkOnPhones(page);
});

test("BR-13-A glaset ligger kvar över tallrikarna när sidan skrollas", async ({ page }) => {
  await page.goto("styleguide");
  const glass = page.getByText("Torsdag: Ugnslax med dill och potatis");
  await page.getByRole("heading", { name: "Glas över tallrikar" }).evaluate((heading) => heading.scrollIntoView());
  const before = await glass.boundingBox();
  await page.evaluate(() => scrollBy(0, 300));
  expect((await glass.boundingBox())?.y).toBe(before?.y);
});

for (const [name, seconds] of [["Kort, 200 ms", 0.2], ["Lång, 380 ms", 0.38]] as const) {
  test(`BR-13-A fjädern ${name} flyttar tallriken, men inte med minskad rörelse`, async ({ page }) => {
    await page.goto("styleguide");
    const button = page.getByRole("button", { name });
    const plate = button.locator("span");
    await expect(plate).toHaveCSS("transition-duration", `${seconds}s`);
    const { x: start } = (await plate.boundingBox()) ?? { x: 0 };
    await button.click();
    await expect.poll(async () => (await plate.boundingBox())?.x).toBeGreaterThan(start + 100);
    const { x: end } = (await plate.boundingBox()) ?? { x: 0 };

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(plate).toHaveCSS("transition-duration", "0s");
    await button.click();
    await expect.poll(async () => (await plate.boundingBox())?.x).toBeLessThan(end - 100);
  });
}

test("BR-13-A /styleguide säger vad man kan göra när sidan inte går att hämta", async ({ page }) => {
  await page.route("**/StyleguideScreen-*.js", (route) => route.abort());
  await page.goto("styleguide");
  await expect(page.getByRole("main")).toHaveText("Sidan gick inte att hämta. Kontrollera nätet och ladda om.");
});
