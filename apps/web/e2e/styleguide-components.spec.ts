import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectToWorkOnPhones } from "./works-on-phones";

const left = async (target: Locator) => (await target.boundingBox())?.x ?? 0;

/** Where the mark is compared with what is chosen. */
const distance = async (mark: Locator, chosen: Locator) => Math.abs((await left(mark)) - (await left(chosen)));

const dock = (page: Page) => page.getByRole("navigation", { name: "Flikar" });

test.beforeEach(({ page }) => page.goto("styleguide"));

test("BR-14-A dockan ligger kvar längst ner och markeringen flyttar till vald flik", async ({ page }) => {
  await expect(dock(page).getByRole("link")).toHaveText(["Hem", "Recept", "Lista", "Hushåll"]);
  await expect(dock(page)).toBeInViewport({ ratio: 1 });
  const list = dock(page).getByRole("link", { name: "Lista" });
  await list.click();
  await expect(list).toHaveAttribute("aria-current", "page");
  await expect(dock(page).locator("[aria-current]")).toHaveCount(1);
  await expect.poll(() => distance(dock(page).locator(".dock-mark"), list)).toBeLessThan(1);
});

test("BR-14-A dockan skymmer inte det sista på sidan", async ({ page }) => {
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const last = await page.locator(".glass-test").boundingBox();
  expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual((await dock(page).boundingBox())?.y ?? 0);
});

test("BR-13-A ett val i Segmented går att byta med tryck och tangentbord", async ({ page }) => {
  const group = page.getByRole("group", { name: "Visa listan för" });
  await group.getByText("Nästa vecka").click();
  await expect(group.getByRole("radio", { name: "Nästa vecka" })).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(group.getByRole("radio", { name: "Den här veckan" })).toBeChecked();
  await expect.poll(() => distance(group.locator(".segmented-mark"), group.locator("label").first())).toBeLessThan(1);
});

test("BR-13-A en Chip säger om den är vald", async ({ page }) => {
  const chips = page.getByRole("group", { name: "Önskemål" });
  const quick = chips.getByRole("button", { name: "Snabbt" });
  await expect(quick).toHaveAttribute("aria-pressed", "false");
  await quick.click();
  await expect(quick).toHaveAttribute("aria-pressed", "true");
});

test("BR-13-A uppskattade priser skrivs med ca, och extrapriser och egna priser har ett ord", async ({ page }) => {
  await expect(page.locator(".price-samples .price")).toHaveText(["32 kr", "Extrapris 25 kr", "ca 24 kr", "Ert pris 1 249 kr"]);
});

test("BR-13-A karusellen stannar vid varje kort och går att bläddra med knappar", async ({ page }) => {
  const carousel = page.getByRole("region", { name: /Resten av veckan/ });
  const cards = carousel.getByRole("listitem");
  const first = await left(cards.nth(0));
  const isAtStart = (card: number) => async () => Math.abs((await left(cards.nth(card))) - first) < 1;
  await carousel.getByRole("button", { name: "Nästa" }).click();
  await expect.poll(isAtStart(1)).toBe(true);
  await carousel.getByRole("button", { name: "Föregående" }).click();
  await expect.poll(isAtStart(0)).toBe(true);
  await carousel.getByRole("list").evaluate((row) => row.scrollBy({ left: 90, behavior: "instant" }));
  await expect.poll(async () => (await isAtStart(0)()) || (await isAtStart(1)())).toBe(true);
});

test("BR-14-B karusellens pil är dämpad när det inte går att bläddra åt det hållet, och behåller fokus", async ({ page }) => {
  const carousel = page.getByRole("region", { name: /Resten av veckan/ });
  const [previous, next] = [carousel.getByRole("button", { name: "Föregående" }), carousel.getByRole("button", { name: "Nästa" })];
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  const cards = await carousel.getByRole("listitem").count();
  await next.focus();
  for (let card = 1; card < cards; card += 1) {
    await page.keyboard.press("Enter");
    await expect(previous).toBeEnabled();
  }
  await carousel.getByRole("list").evaluate((row) => row.scrollTo({ left: row.scrollWidth, behavior: "instant" }));
  await expect(next).toBeDisabled();
  await expect(next).toBeFocused();
});

test("BR-13-A toasten ligger ovanför dockan, tar ingen höjd och försvinner av sig själv", async ({ page }) => {
  await page.clock.install();
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await page.getByRole("button", { name: "Med Ångra" }).click();
  const toast = page.locator(".toast");
  await expect(toast).toHaveText(/Ugnslax .* är borttagen/);
  const bottom = () => toast.evaluate((box) => box.getBoundingClientRect().bottom);
  await expect.poll(bottom).toBeLessThanOrEqual((await dock(page).boundingBox())?.y ?? 0);
  expect(await height()).toBe(before);
  await page.clock.runFor(9000);
  await expect(toast).toBeHidden();
});

test("BR-13-A toasten försvinner inte medan någon är på väg att trycka på Ångra", async ({ page }) => {
  await page.clock.install();
  await page.getByRole("button", { name: "Med Ångra" }).click();
  await page.getByRole("button", { name: "Ångra", exact: true }).focus();
  await page.clock.runFor(20_000);
  await page.getByRole("button", { name: "Ångra", exact: true }).click();
  await expect(page.locator(".toast")).toHaveText(/är tillbaka/);
  await page.getByRole("button", { name: "Stäng meddelandet" }).click();
  await expect(page.locator(".toast")).toBeHidden();
});

test("BR-13-A högst två suddiga ytor syns samtidigt", async ({ page }) => {
  const blurred = () =>
    page.evaluate(() => {
      const seen = [...document.querySelectorAll("*")].filter((element) => {
        const { top, bottom, height } = element.getBoundingClientRect();
        return height > 0 && bottom > 0 && top < innerHeight && getComputedStyle(element).backdropFilter !== "none";
      });
      return seen.length;
    });
  await page.getByRole("button", { name: "Med Ångra" }).click();
  await page.locator(".glass-test").scrollIntoViewIfNeeded();
  expect(await blurred()).toBe(2);
  await page.getByRole("button", { name: "Kort ark" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect.poll(blurred).toBe(1);
});

test("BR-13-A fokus hamnar på toasten när den tryckta knappen försvinner", async ({ page }) => {
  await page.getByRole("button", { name: "Med Ångra" }).click();
  await page.getByRole("button", { name: "Ångra", exact: true }).click();
  await expect(page.locator(".toast")).toBeFocused();
  await page.getByRole("button", { name: "Stäng meddelandet" }).click();
  await expect(page.locator(".toast")).toBeFocused();
});

test("BR-13-A inget rör sig när mobilen har minskad rörelse", async ({ page }) => {
  const moving = () => page.evaluate(() => document.getAnimations().length);
  const presses = [
    page.getByRole("link", { name: "Lista" }),
    page.getByText("Nästa vecka"),
    page.getByRole("button", { name: "Snabbt" }),
    page.getByRole("checkbox").first(),
    page.getByRole("button", { name: "Med Ångra" }),
    page.getByRole("button", { name: "Kort ark" }),
    page.getByRole("dialog").getByRole("button", { name: "Stäng" }),
  ];
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".carousel-row").first()).toHaveCSS("scroll-behavior", "auto");
  for (const target of presses) {
    await target.click();
    expect(await moving()).toBe(0);
  }
});

const states: Record<string, (page: Page) => Promise<void>> = {
  "en toast": (page) => page.getByRole("button", { name: "Med Ångra" }).click(),
  "en upptagen toast": (page) => page.getByRole("button", { name: "Upptaget", exact: true }).click(),
  "menyn för en rad": (page) => page.getByRole("button", { name: /^Mer om Mellanmjölk/ }).click(),
  "ett upptaget ark": async (page) => {
    await page.getByRole("button", { name: "Upptaget ark" }).click();
    await page.getByRole("button", { name: "Spara" }).click();
  },
};

for (const [name, show] of Object.entries(states)) {
  test(`BR-13-B ${name} fungerar på små mobiler`, async ({ page }) => {
    // Without the time that axe otherwise has to wait for.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await show(page);
    await expectToWorkOnPhones(page);
  });
}

test("BR-13-B kryssrutor och val är minst 44 px höga", async ({ page }) => {
  // The label of a text field is a heading, so the field is measured instead.
  const heights = await page.locator("label:not(.ware-form label), .ware-form input").evaluateAll((controls) => controls.map((control) => control.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(5);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
});
