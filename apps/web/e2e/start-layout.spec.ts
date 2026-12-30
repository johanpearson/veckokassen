import { expect, type Locator, type Page, test } from "@playwright/test";
import { callFunction, createAccount, createAccountWithHousehold, letRunApp, signIn } from "./accounts";
import { goTo, title } from "./open-list";
import { skipWelcome } from "./skip-welcome";
import { answerStartTab } from "./start-tab";
import { expectToWorkOnPhones } from "./works-on-phones";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const card = (page: Page) => page.locator(".surface-milk");
/** An Android keyboard covers the page from about here in 390 × 844. */
const keyboardTop = 450;
async function expectAboveKeyboard(...targets: Locator[]) {
  for (const target of targets) {
    const box = await target.boundingBox();
    expect((box?.y ?? Infinity) + (box?.height ?? 0)).toBeLessThan(keyboardTop);
  }
}

test("BR-13-A, BR-19-D fälten syns ovanför tangentbordet, och det som sparas syns innan kontot skapas", async ({ page }) => {
  await page.goto("");
  await card(page).getByLabel("Lösenord").focus();
  await expectAboveKeyboard(page.getByLabel("E-postadress"), page.getByLabel("Lösenord"), button(page, "Logga in"));
  await expectToWorkOnPhones(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, "Skapa konto").click();
  await expect(title(page)).toHaveText("Skapa konto");
  // The button is further down, since what is saved is said before it.
  await expectAboveKeyboard(page.getByLabel("E-postadress"), page.getByLabel("Lösenord"));
  await expect(card(page).getByText("Vi sparar din e-postadress")).toBeInViewport({ ratio: 1 });
  await expectToWorkOnPhones(page);
});

for (const [address, text] of [
  ["inbjudan", "Du är inbjuden till ett hushåll."],
  ["nytt-hushall", "Du är inbjuden att starta ett eget hushåll."],
] as const) {
  test(`BR-13-A fälten syns ovanför tangentbordet också med texten om inbjudan på /${address}`, async ({ page }) => {
    await page.goto(`${address}#7KQ2M-XR4TB`);
    await expect(page.getByText(text)).toBeVisible();
    await expectAboveKeyboard(page.getByLabel("E-postadress"), page.getByLabel("Lösenord"));
  });
}

test("BR-8-A, BR-14-D den som inte har något hushåll skriver koden i ett kort, och går sedan med", { tag: "@webkit" }, async ({ page }) => {
  const { code } = await callFunction("create_invite", await createAccountWithHousehold());
  await signIn(page, await createAccount(), "");
  await expect(card(page).getByLabel("Kod")).toBeVisible();
  await expect(card(page).filter({ hasText: "Logga ut" }).getByRole("button")).toHaveText(["Försök igen", "Logga ut", "Radera mitt konto"]);
  await expectToWorkOnPhones(page);
  await page.getByLabel("Kod").fill(code);
  await button(page, "Gå med i hushållet").click();
  await skipWelcome(page);
  await expect(title(page)).toHaveText("Var ska appen öppnas?");
  await expect(card(page).getByRole("button")).toHaveCount(2);
  await expectToWorkOnPhones(page);
  await answerStartTab(page, "Hem");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
});

test("BR-21-A, BR-21-C en inbjudan till ett eget hushåll öppnas i ett kort, och Hushåll i appen har hushållen i ett", async ({ page, browser }) => {
  const runner = await createAccountWithHousehold();
  letRunApp(runner);
  const { code } = await callFunction("create_household_invite", runner);
  await signIn(page, await createAccount(), "");
  await page.getByLabel("Kod").fill(code);
  await button(page, "Gå med i hushållet").click();
  await expect(title(page)).toHaveText("Starta ert hushåll");
  await expect(card(page).getByLabel("Vad ska hushållet heta?")).toBeFocused();
  await expectToWorkOnPhones(page);

  // The database is shared by all tests, so households.spec.ts checks the rest with a few made up ones.
  const phone = await (await browser.newContext()).newPage();
  await signIn(phone, runner, "profil");
  await goTo(phone, "Hushåll i appen");
  await expect(card(phone).getByRole("list", { name: "Hushåll", exact: true }).getByRole("switch").first()).toBeVisible();
});
