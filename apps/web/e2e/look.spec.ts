import { expect, type Page, test } from "@playwright/test";
import { createAccountWithHousehold, openTab, signIn, signOut } from "./accounts";
import { goTo, title } from "./open-list";
import { openProfile } from "./open-profile";
import { expectToWorkOnPhones } from "./works-on-phones";

const light = "rgb(246, 245, 241)";
const dark = "rgb(18, 26, 22)";
const choice = (page: Page, name: string) => page.getByRole("group", { name: "Utseende" }).getByRole("radio", { name, exact: true });
/** The page, and the phone's own parts: the status bar, and the keyboard and the scrollbars. */
async function expectLook(page: Page, background: string) {
  await expect(page.locator("body")).toHaveCSS("background-color", background);
  await expect(page.locator("meta[name=theme-color]")).toHaveAttribute("content", background === dark ? "#121A16" : "#F6F5F1");
  await expect(page.locator("html")).toHaveCSS("color-scheme", background === dark ? "dark" : "light");
}

test("BR-13-C appen följer mobilen från början, också när mobilen byter läge", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await openProfile(page, await createAccountWithHousehold());
  await expect(choice(page, "Följ mobilen")).toBeChecked();
  await expectLook(page, dark);
  await page.emulateMedia({ colorScheme: "light" });
  await expectLook(page, light);
  await expectToWorkOnPhones(page);
});

test("BR-13-C valet sparas på mobilen, och gäller utan nät, efter en utloggning och i en flik till", { tag: "@webkit" }, async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openProfile(page, await createAccountWithHousehold());
  const other = await context.newPage();
  await other.goto("profil");
  await expectLook(other, light);
  await context.setOffline(true);
  await choice(page, "Mörkt").click();
  await expectLook(page, dark);
  await expectLook(other, dark);
  await expect(choice(other, "Mörkt")).toBeChecked();
  await context.setOffline(false);
  await expectToWorkOnPhones(page);
  await signOut(page);
  await expectLook(page, dark);
});

test("BR-13-C Ljust gäller fast mobilen är mörk, och Följ mobilen går att välja igen", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await openProfile(page, await createAccountWithHousehold());
  await choice(page, "Ljust").click();
  await expectLook(page, light);
  await page.reload();
  await expect(choice(page, "Ljust")).toBeChecked();
  await expectLook(page, light);
  await choice(page, "Följ mobilen").click();
  await expectLook(page, dark);
  await page.emulateMedia({ colorScheme: "light" });
  await expectLook(page, light);
});

test("BR-13-C rätt läge visas innan appen har startat", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("veckokassen-look", "dark"));
  await page.route("**/assets/*.js", (route) => route.abort());
  await page.goto("");
  await expectLook(page, dark);
});
