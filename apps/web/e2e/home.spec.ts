import { execSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { createAccountWithHousehold, signIn } from "./accounts";
import { newYearsDay } from "./open-list";

const commit = execSync("git rev-parse --short=7 HEAD", { encoding: "utf8" }).trim();

let account: { email: string };
test.beforeAll(async () => {
  account = await createAccountWithHousehold();
});
test.beforeEach(async ({ page }) => {
  await signIn(page, account);
  await expect(page.getByText("Ditt hushåll: 1 person")).toBeVisible();
});

// Stickprov is gone, but its addresses may be saved on a phone.
for (const path of ["", "recept/42", "stickprov", "stickprov/00000000-0000-4000-8000-000000000001"]) {
  test(`BR-9-A startsidan visar namn och version på /veckokassen/${path}, även efter omladdning`, async ({ page }) => {
    await page.goto(path);
    await page.reload();
    await expect(page).toHaveTitle("Veckokassen");
    await expect(page.getByRole("banner").getByText("Veckokassen")).toBeVisible();
    await expect(page.getByText(`Version ${commit}`)).toBeVisible();
  });
}

test("BR-13-B startsidan har inga axe-fel", async ({ page }) => {
  await page.goto("");
  await expect(page.getByRole("button", { name: "Fisk Fritt" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("BR-13-A startsidan ser likadan ut som senast godkända skärmbild", async ({ page }) => {
  // The title has the number of the week.
  await page.clock.setFixedTime(newYearsDay);
  await page.goto("");
  await expect(page.getByText("Ditt hushåll: 1 person")).toBeVisible();
  await expect(page.getByRole("group", { name: "Vuxna" })).toBeVisible();
  await expect(page.getByText("Inget uteslutet")).toBeVisible();
  await expect(page).toHaveScreenshot("home.png", { mask: [page.getByText(`Version ${commit}`)] });
});

test("BR-13-A Familjen Grotesk laddas från appen själv", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (request) => requested.push(request.url()));
  await page.goto("");
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === "loaded").map((font) => font.family.replaceAll('"', ""));
  });
  expect(new Set(loaded)).toEqual(new Set(["Familjen Grotesk"]));
  expect(requested.filter((url) => !url.startsWith("http://localhost:4173/") && !url.startsWith(`${process.env.VITE_SUPABASE_URL}/`))).toEqual([]);
});

test("BR-13-A layouten håller i 360 px och är högst 480 px bred och centrerad", async ({ page }) => {
  await page.goto("");
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await page.getByRole("banner").boundingBox()).toMatchObject({ x: 400, width: 480 });
  expect(await page.getByRole("link", { name: "Hitta recept" }).boundingBox()).toMatchObject({ x: 420, width: 440 });
});

test("BR-13-B tryckytor är minst 44 px och fokus syns", async ({ page }) => {
  await page.goto("");
  await expect(page.locator("summary")).toBeVisible();
  const howOften = ["Fisk", "Vego", "Kyckling", "Nöt", "Fläsk"].flatMap((type) => ["0", "1", "2", "3", "Fritt"].map((choice) => `${type} ${choice}`));
  const controls = [
    { control: page.getByRole("link", { name: "Våra recept" }), outlineColor: "rgb(255, 255, 255)" },
    ...["Den här veckan", "Nästa vecka", "Färre: Vuxna", "Fler: Vuxna", "Färre: Barn", "Fler: Barn", "Färre: Middagar", "Fler: Middagar", "Färre: Matlådor", "Fler: Matlådor", ...howOften, "Snabbt", "Enkelt", "Långkok", "Bra matlåda", "Budget i kronor", "Så billigt som möjligt", "Spelar ingen roll"].map((name) => ({
      control: page.getByRole("button", { name }),
      outlineColor: "rgb(26, 23, 25)",
    })),
    { control: page.locator("summary"), outlineColor: "rgb(26, 23, 25)" },
    { control: page.getByRole("link", { name: "Vårt hushåll" }), outlineColor: "rgb(26, 23, 25)" },
    { control: page.getByRole("link", { name: "Våra butiker" }), outlineColor: "rgb(26, 23, 25)" },
    { control: page.getByRole("button", { name: "Logga ut" }), outlineColor: "rgb(26, 23, 25)" },
    { control: page.getByRole("link", { name: "Hitta recept" }), outlineColor: "rgb(26, 23, 25)" },
  ];
  await expect(page.getByRole("link").or(page.getByRole("button")).or(page.locator("summary"))).toHaveCount(controls.length);
  for (const { control, outlineColor } of controls) {
    const box = await control.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
    await expect(control).toHaveCSS("outline-style", "solid");
    await expect(control).toHaveCSS("outline-width", "3px");
    await expect(control).toHaveCSS("outline-color", outlineColor);
  }
});
