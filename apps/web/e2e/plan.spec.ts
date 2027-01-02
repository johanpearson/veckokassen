import { expect, type Locator, test } from "@playwright/test";
import { createAccountWithHousehold, signIn, tabs } from "./accounts";
import { planEveryWeek } from "./choose-recipe";
import { monday } from "./open-list";
import { expectNoAxeErrors } from "./works-on-phones";

let account: { email: string };
test.beforeAll(async () => {
  account = await createAccountWithHousehold();
});
test.beforeEach(async ({ page }) => {
  await signIn(page, account);
  await expect(tabs(page)).toBeVisible();
});

test("BR-13-B Planera har inga axe-fel", async ({ page }) => {
  // Other days have fewer dinners left.
  await page.clock.setFixedTime(monday);
  await page.goto("planera");
  await expect(page.getByText("2 vuxna och 7 middagar")).toBeVisible();
  await expectNoAxeErrors(page);
});

test("BR-13-A Planera ser likadan ut som senast godkända skärmbild", async ({ page }) => {
  const planned = await createAccountWithHousehold();
  await planEveryWeek(planned, { children: ["child_1_3"], dinners: 5, lunchboxes: 4, fisk: 2, vego: 2, nöt: 1, snabb: true });
  await page.evaluate(() => localStorage.clear());
  await signIn(page, planned);
  // The text says which days are left.
  await page.clock.setFixedTime(monday);
  await page.goto("planera");
  await expect(tabs(page)).toBeVisible();
  await expect(page.getByText(/^2 vuxna, 1 barn, 5 middagar och 4 matlådor$/)).toBeVisible();
  await expect(page).toHaveScreenshot("plan.png");
});

test("BR-13-A Familjen Grotesk laddas från appen själv", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (request) => requested.push(request.url()));
  await page.goto("planera");
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === "loaded").map((font) => font.family.replaceAll('"', ""));
  });
  expect(new Set(loaded)).toEqual(new Set(["Familjen Grotesk"]));
  expect(requested.filter((url) => !url.startsWith("http://localhost:4173/") && !url.startsWith(`${process.env.VITE_SUPABASE_URL}/`))).toEqual([]);
});

test("BR-13-A layouten håller i 360 px och är högst 480 px bred och centrerad", async ({ page }) => {
  await page.goto("planera");
  await expect(page.getByRole("link", { name: "Hitta recept" })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await page.getByRole("banner").boundingBox()).toMatchObject({ x: 400, width: 480 });
  expect(await page.getByRole("link", { name: "Hitta recept" }).boundingBox()).toMatchObject({ x: 420, width: 440 });
});

test("BR-13-A Hitta recept visas när valen är hämtade, så att den inte flyttar sig under fingret", async ({ page }) => {
  let answer = () => {};
  const isTimeToAnswer = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/households?*week_plans*", async (route) => {
    await isTimeToAnswer;
    await route.continue();
  });
  await page.goto("planera");
  await expect(page.getByText("Hämtar valen.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Hitta recept" })).toHaveCount(0);
  answer();
  await page.getByRole("link", { name: "Hitta recept" }).click();
  await expect(page.getByRole("link", { name: "Till inköpslistan" })).toBeVisible();
});

test("BR-13-B tryckytor är minst 44 px och fokus syns", async ({ page }) => {
  // On the weekend the next week is chosen instead, and Tab goes there.
  await page.clock.setFixedTime(monday);
  await page.goto("planera");
  // With the keyboard, so that the focus shows.
  await page.getByRole("button", { name: "Ändra för veckan" }).press("Enter");
  await expect(page.getByRole("radio", { name: "Fisk Fritt" })).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "Hem" }).focus();
  const howOften = ["Fisk", "Vego", "Kyckling", "Nöt", "Fläsk"].flatMap((type) => ["0", "1", "2", "3", "Fritt"].map((choice) => `${type} ${choice}`));
  const radios = page.getByRole("radio");
  await expect(radios).toHaveCount(howOften.length + 2);
  for (const name of ["Den här veckan", "Nästa vecka", ...howOften]) {
    const box = await radios.and(page.getByLabel(name, { exact: true })).boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0), name).toBeGreaterThanOrEqual(44);
  }
  // Tab goes to the chosen one, and the arrows to the others.
  const chosen = (name: string) => ({ control: page.getByRole("radio", { name }), ring: page.locator("label").filter({ has: page.getByRole("radio", { name }) }), outlineColor: "rgb(22, 24, 23)" });
  const button = (name: string) => ({ control: page.getByRole("button", { name }), outlineColor: "rgb(22, 24, 23)" });
  const controls: { control: Locator; ring?: Locator; outlineColor: string }[] = [
    { control: page.getByRole("banner").getByRole("link", { name: "Hem" }), outlineColor: "rgb(22, 24, 23)" },
    chosen("Den här veckan"),
    ...["Klar", "Färre: Vuxna", "Fler: Vuxna", "Färre: Barn", "Fler: Barn", "Färre: Middagar", "Fler: Middagar", "Färre: Matlådor", "Fler: Matlådor"].map(button),
    ...["Fisk", "Vego", "Kyckling", "Nöt", "Fläsk"].map((type) => chosen(`${type} Fritt`)),
    ...["Snabbt", "Enkelt", "Långkok", "Bra matlåda", "Kalorisnålt", "Proteinrikt", "Fiberrikt", "Budget i kronor", "Så billigt som möjligt", "Spelar ingen roll"].map(button),
    { control: page.getByRole("textbox", { name: "Behöver ätas upp" }), outlineColor: "rgb(22, 24, 23)" },
    button("Lägg till"),
    { control: page.getByRole("link", { name: "Hitta recept" }), outlineColor: "rgb(22, 24, 23)" },
    ...["Hem", "Recept", "Lista", "Hushåll"].map((name) => ({ control: tabs(page).getByRole("link", { name }), outlineColor: "rgb(22, 24, 23)" })),
  ];
  await expect(page.getByRole("link").or(page.getByRole("button"))).toHaveCount(controls.filter(({ ring }) => !ring).length - 1);
  for (const { control, ring = control, outlineColor } of controls) {
    const box = await control.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
    await expect(control).toBeFocused();
    await expect(ring).toHaveCSS("outline-style", "solid");
    await expect(ring).toHaveCSS("outline-width", "3px");
    await expect(ring).toHaveCSS("outline-color", outlineColor);
    await page.keyboard.press("Tab");
  }
});
