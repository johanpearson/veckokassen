import { execSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const commit = execSync("git rev-parse --short=7 HEAD", { encoding: "utf8" }).trim();

for (const path of ["", "recept/42"]) {
  test(`BR-9-A startsidan visar namn och version på /veckokassen/${path}, även efter omladdning`, async ({ page }) => {
    await page.goto(path);
    await page.reload();
    await expect(page).toHaveTitle("Veckokassen");
    await expect(page.getByRole("heading", { name: "Veckokassen" })).toBeVisible();
    await expect(page.getByText(`Version ${commit}`)).toBeVisible();
  });
}

test("BR-13-B startsidan har inga axe-fel", async ({ page }) => {
  await page.goto("");
  await expect(page.getByRole("heading")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
