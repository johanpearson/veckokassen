import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { fetchLink } from "./add-recipe";
import { sheet } from "./list-sheets";
import { expectToWorkOnPhones } from "./works-on-phones";

declare global {
  interface Window {
    starts: number[];
  }
}

const title = "Ugnslax med dill";
/** Signed in at Hem, with one recipe from a link. */
async function start(page: Page) {
  const account = await createAccountWithHousehold();
  const body = { title, minutes: 35, servings: 2, source_url: "https://www.exempel.se/lax", ingredients: [{ original: "600 g laxfilé", status: "clear", item: "laxfilé", amount: 600, unit: "g" }] };
  const response = await callSupabase("/rest/v1/rpc/save_recipe", { method: "POST", body: JSON.stringify(body) }, account.token);
  expect(response.ok).toBe(true);
  await signIn(page, account);
}

/** How far below its place the recipe's name is when it starts to move. Empty when nothing moves. */
async function openAndMeasure(page: Page) {
  await openTab(page, "Recept");
  await page.evaluate(() => {
    window.starts = [];
    document.addEventListener("transitionrun", ({ propertyName }) => {
      const top = document.querySelector("main h1")?.getBoundingClientRect().top;
      if (propertyName === "translate" && top !== undefined) window.starts.push(top);
    });
  });
  await page.getByRole("link", { name: title }).click();
  const name = page.getByRole("heading", { level: 1, name: title });
  await expect(name).toBeInViewport();
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  const top = (await name.boundingBox())?.y ?? 0;
  return (await page.evaluate(() => window.starts)).map((from) => from - top);
}

test("BR-13-A receptet kommer in nerifrån", async ({ page }) => {
  await start(page);
  const [from] = await openAndMeasure(page);
  expect(from).toBeGreaterThan(400);
});

test("BR-13-A med mindre rörelse byts sidan utan att receptet glider", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page);
  expect(await openAndMeasure(page)).toEqual([]);
});

test("BR-12 mattyp och stil väljs i ett ark som går att stänga utan att något ändras", async ({ page }) => {
  await start(page);
  await openTab(page, "Recept");
  await page.getByRole("link", { name: title }).click();
  const change = page.getByRole("button", { name: "Ändra mattyp och stil" });
  await change.click();
  const choices = sheet(page, "Mattyp och stil");
  await choices.getByRole("button", { name: "Vego" }).click();
  await expectToWorkOnPhones(page);
  await page.keyboard.press("Escape");
  await expect(choices).toBeHidden();
  await expect(change).toBeFocused();
  await expect(page.getByText("Fisk, enkelt", { exact: true })).toBeVisible();
});

test("BR-13-A den som stannar kvar efter frågan har kvar mattypen som inte är sparad", async ({ page }) => {
  await start(page);
  await openTab(page, "Recept");
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("button", { name: "Ändra mattyp och stil" }).click();
  const vego = sheet(page, "Mattyp och stil").getByRole("button", { name: "Vego" });
  await vego.click();
  for (const stay of [() => page.getByRole("button", { name: "Stanna kvar" }).click(), () => page.keyboard.press("Escape")]) {
    await page.evaluate(() => void setTimeout(() => history.back()));
    const question = sheet(page, "Lämna utan att spara?");
    await expect(question).toBeVisible();
    await stay();
    await expect(question).toBeHidden();
    await expect(vego).toHaveAttribute("aria-pressed", "true");
  }
});

test("BR-12-B fältet man skriver i syns ovanför tangentbordet, även när raderna blir fler", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.goto("vara-recept/nytt");
  // About what a keyboard leaves of the screen.
  await page.setViewportSize({ width: 390, height: 420 });
  for (const label of ["Titel", "Tid i minuter", "Portioner", "Gör så här"]) {
    await page.getByLabel(label).focus();
    await expect(page.getByLabel(label)).toBeInViewport({ ratio: 1 });
  }
  const ingredient = page.getByLabel("Lägg till en ingrediens");
  await ingredient.focus();
  // The last one opens the fields for its amount.
  for (const row of ["500 g blandfärs", "2 dl ris", "1 dl lingon", "smör"]) {
    await page.keyboard.type(row);
    await page.keyboard.press("Enter");
    await expect(ingredient).toHaveValue("");
    await expect(ingredient).toBeFocused();
    await expect(ingredient).toBeInViewport({ ratio: 1 });
  }
  for (const label of ["Vara", "Mängd"]) {
    await page.getByLabel(label).focus();
    await expect(page.getByLabel(label)).toBeInViewport({ ratio: 1 });
  }
});

test("BR-11-D en osäker rad är märkt med ikon och text, och de säkra är det inte", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.goto("vara-recept");
  const ingredients = [
    { original: "400 g halloumi", confident: true, item: "halloumi", amount: 400, unit: "g", notes: [] },
    { original: "en rejäl näve bladpersilja", confident: false, item: null, amount: null, unit: null, notes: [] },
    { original: "kycklingfilé", confident: false, item: null, amount: null, unit: null, notes: [] },
  ];
  const json = { title, minutes: 45, servings: 4, url: `https://www.exempel.se/${randomUUID()}`, ingredients };
  await page.route("**/functions/v1/importera-recept", (route) => route.fulfill({ json, headers: { "access-control-allow-origin": "*" } }));
  await fetchLink(page, json.url);
  const marks = page.getByRole("listitem").locator(".unsure").filter({ has: page.locator("svg") });
  await expect(marks).toHaveText(["Osäker rad. Skriv vara och mängd.", "Ange mängd, till exempel 25 g."]);
  await expectToWorkOnPhones(page);
});
