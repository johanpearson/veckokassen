import { expect, type Page, test } from "@playwright/test";
import { acceptInvite, callFunction, createAccount, createAccountWithHousehold, fillAndSignIn, openTab, signIn, tabs } from "./accounts";
import { goTo, title } from "./open-list";
import { answerStartTab } from "./start-tab";
import { expectToWorkOnPhones } from "./works-on-phones";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

/** Has just used the code of an invite. */
async function joinHousehold() {
  const owner = await createAccountWithHousehold();
  await callFunction("rename_household", owner, { name: "Familjen Ek" });
  const account = await createAccount();
  await acceptInvite(account, (await callFunction("create_invite", owner)).code);
  return account;
}
async function openWelcome(page: Page, account: { email: string }) {
  await page.goto("");
  await fillAndSignIn(page, account);
  await expect(title(page)).toHaveText("Välkommen till Familjen Ek");
}

test("BR-23-H den som går med ser vad hushållet delar, anger sitt namn och får veta hur appen läggs på hemskärmen", { tag: "@webkit" }, async ({ page }) => {
  await openWelcome(page, await joinHousehold());
  await expect(page.getByRole("listitem")).toHaveText([/^Veckans middagar/, /^Recepten/, /^Inköpslistan/, /^Allergier och ogillat/]);
  await expect(page).toHaveScreenshot("welcome.png", { fullPage: true });
  await page.getByLabel("Vad heter du?").fill("  Kim ");
  await press(page, "Fortsätt");
  await answerStartTab(page, "Hem");

  await expect(title(page)).toHaveText("Lägg appen på hemskärmen");
  await page.getByRole("radio", { name: "iPhone" }).check();
  await expect(page.getByRole("listitem").first()).toContainText("Safari");
  await expect(page.getByText("På iPhone krävs det för att få notiser.")).toBeVisible();
  await expect(page).toHaveScreenshot("iphone.png", { fullPage: true });
  await page.getByRole("radio", { name: "Android" }).check();
  await expect(page.getByRole("listitem").first()).toContainText("Chrome");
  await expect(page).toHaveScreenshot("android.png", { fullPage: true });
  await expectToWorkOnPhones(page);

  // Only once, also for the person who opens the app from the home screen now.
  await page.goto("");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  // Not with page.goto: the network process in Playwright's WebKit sometimes crashes when a page is left while it still fetches, see #343.
  await openTab(page, "Hushåll");
  await goTo(page, "Min profil");
  await expect(page.getByLabel("Namn")).toHaveValue("Kim");
});

test("BR-23-H det går att hoppa över, och ett namn som inte gick att spara tappas inte", async ({ page }) => {
  await openWelcome(page, await joinHousehold());
  await expectToWorkOnPhones(page);
  await page.context().setOffline(true);
  await page.getByLabel("Vad heter du?").fill("Kim");
  await press(page, "Fortsätt");
  await expect(page.getByRole("alert")).toHaveText("Det sparades inte. Kontrollera nätet och försök igen.");
  await expect(page.getByLabel("Vad heter du?")).toHaveValue("Kim");
  await page.context().setOffline(false);
  await press(page, "Hoppa över");
  await answerStartTab(page, "Hem");
  await expect(tabs(page)).toBeVisible();
});

test.describe("på en Android", () => {
  test.use({ userAgent: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36" });
  test("BR-23-H mobilens egna steg visas först", async ({ page }) => {
    await openWelcome(page, await joinHousehold());
    await press(page, "Fortsätt");
    await answerStartTab(page, "Lista");
    await expect(page.getByRole("radio", { name: "Android" })).toBeChecked();
    await press(page, "Fortsätt");
    await expect(title(page)).toHaveText("Inköpslista");
  });
});

test("BR-23-H den installerade appen visar inte hur den läggs på hemskärmen", async ({ page }) => {
  await page.addInitScript(() => {
    const ask = window.matchMedia.bind(window);
    window.matchMedia = (query) => ask(query === "(display-mode: standalone)" ? "all" : query);
  });
  await openWelcome(page, await joinHousehold());
  await press(page, "Fortsätt");
  await answerStartTab(page, "Hem");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
});

test("BR-23-H ett tryck på Hoppa över medan namnet sparas ändrar inget", async ({ page }) => {
  await openWelcome(page, await joinHousehold());
  const { promise, resolve } = Promise.withResolvers<void>();
  await page.route("**/rpc/save_my_name", async (route) => {
    await promise;
    await route.continue();
  });
  await page.getByLabel("Vad heter du?").fill("Kim");
  await press(page, "Fortsätt");
  await press(page, "Hoppa över");
  await expect(title(page)).toHaveText("Välkommen till Familjen Ek");
  resolve();
  await answerStartTab(page, "Hem");
  await expect(title(page)).toHaveText("Lägg appen på hemskärmen");
});

test("BR-23-I Min profil förklarar varifrån recept och priser kommer, vad som delas och att förpackningen ska läsas", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold(), "profil");
  await page.getByRole("link", { name: "Så funkar appen" }).click();
  await expect(title(page)).toHaveText("Så funkar appen");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Recepten", "Priserna", "Allergier", "Det ni delar"]);
  await expect(page.getByText("Läs alltid originalreceptet och förpackningen när någon är allergisk.")).toBeVisible();
  await expect(page).toHaveScreenshot("how-it-works.png", { fullPage: true });
  await expectToWorkOnPhones(page);
  await page.getByRole("link", { name: "Min profil" }).click();
  await expect(title(page)).toHaveText("Min profil");
});
