import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, runSql, signIn } from "./accounts";
import { newYearsDay } from "./open-list";
import { showWholePage } from "./whole-page";

const id = "00000000-0000-4000-8000-000000000001";
const migrations = new URL("../../../supabase/migrations/", import.meta.url).pathname;

const title = "Ugnsbakad lax med potatis och kall dillsås";
async function openRecipe(page: Page) {
  await signIn(page, await createAccountWithHousehold());
  await page.goto(`vara-recept/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
}
// The second test changes the name for a moment, so they must not run at the same time.
test.describe.configure({ mode: "serial" });

function readPackAgain() {
  const latest = readdirSync(migrations).filter((file) => file.endsWith("_starter_recipes.sql")).sort().at(-1);
  execFileSync("npx", ["supabase", "db", "query", "--file", `${migrations}${latest}`], { stdio: "pipe" });
}
// Also when the second test stops halfway.
test.afterAll(readPackAgain);

test("BR-11-A receptet kommer från Veckokassen och visar stegen i stället för en länk", async ({ page }) => {
  await page.clock.setFixedTime(newYearsDay);
  await openRecipe(page);
  await expect(page.getByText("40 min, 4 portioner, från Veckokassen")).toBeVisible();
  await expect(page.getByText("1. Sätt ugnen på 175 grader.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Läs stegen/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ändra receptet" })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await showWholePage(page);
  await expect(page).toHaveScreenshot("starter-recipe.png");
});

test("BR-11-A hjärtat och anteckningarna är kvar när startpaketet läses in igen", async ({ page }) => {
  await openRecipe(page);
  await page.getByRole("button", { name: "Spara i Våra recept" }).click();
  await expect(page.getByText("Sparat i Våra recept.")).toBeVisible();
  await page.getByLabel("Egna anteckningar").fill("halv sats räcker");
  await page.getByRole("button", { name: "Spara anteckningar" }).click();
  await expect(page.getByText("Anteckningarna är sparade.")).toBeVisible();

  runSql(`update public.recipes set title = 'Gammalt namn' where id = '${id}'`);
  readPackAgain();

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByRole("listitem")).toHaveCount(8);
  await expect(page.getByLabel("Egna anteckningar")).toHaveValue("halv sats räcker");
  await expect(page.getByRole("button", { name: "Ta bort från Våra recept" })).toBeVisible();
});
