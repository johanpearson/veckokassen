import { execFileSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccount, createAccountWithHousehold, createHousehold, newEmail, openTab, password, signIn, tabs } from "./accounts";

const fillIn = async (page: Page, email: string, secret: string) => {
  await page.getByLabel("E-postadress").fill(email);
  await page.getByLabel("Lösenord").fill(secret);
};
/** The access token lasts an hour. There is no public way to make it run out, so this edits what Supabase stored. */
const expireToken = (page: Page) =>
  page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem("veckokassen-auth") ?? "");
    localStorage.setItem("veckokassen-auth", JSON.stringify({ ...session, expires_at: 1 }));
  });
const signOutForGood = async (page: Page) => {
  // The app reloads the page itself, after "Logga in" is already shown. Two reloads at once stop each other.
  const reloadedByApp = page.waitForEvent("load");
  await openTab(page, "Hushåll");
  await page.getByRole("link", { name: "Min profil" }).click();
  await page.getByRole("button", { name: "Logga ut" }).click();
  await reloadedByApp;
  await expect(page.getByRole("heading")).toHaveText("Logga in");
  await page.reload();
  await expect(page.getByRole("heading")).toHaveText("Logga in");
};
const openSignUp = async (page: Page) => {
  await page.goto("");
  await page.getByRole("button", { name: "Skapa konto" }).click();
  await expect(page.getByRole("heading")).toHaveText("Skapa konto");
};

test("BR-8-C skapa konto, få ett hushåll med skriptet och se det i appen", async ({ page }) => {
  await openSignUp(page);
  await fillIn(page, newEmail(), password);
  await page.getByRole("button", { name: "Skapa konto" }).click();
  await expect(page.getByText("Ditt konto hör inte till något hushåll än.")).toBeVisible();
  createHousehold({ id: await page.getByTestId("account-id").innerText() });
  await page.getByRole("button", { name: "Försök igen" }).click();
  await expect(tabs(page)).toBeVisible();
});

test("BR-8-C inloggningen finns kvar när appen öppnas igen, tills man loggar ut", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account);
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto("");
  await expect(tabs(reopened)).toBeVisible();
  await signOutForGood(reopened);
});

test("BR-8-C inloggningen finns kvar utan nät, även när den behöver förnyas", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account);
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await expireToken(page);
  await page.close();
  await context.setOffline(true);
  const offline = await context.newPage();
  await offline.goto("");
  await expect(offline.getByRole("heading")).toHaveText(/^Vecka \d+/);
  await expect(offline.getByRole("alert")).toHaveText("Vi når inte veckan. Kontrollera nätet och försök igen.");
  await context.setOffline(false);
  await offline.getByRole("button", { name: "Försök igen" }).click();
  await expect(tabs(offline)).toBeVisible();
});

test("BR-8-C när servern inte svarar säger appen det, och det går att logga ut", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await expireToken(page);
  await page.route("**/auth/v1/token*", () => new Promise(() => {}));
  await page.reload();
  await openTab(page, "Hushåll");
  await expect(page.getByText("Vi når inte hushållet.")).toBeVisible({ timeout: 17_000 });
  await signOutForGood(page);
});

test("BR-8-C en länk kan inte byta konto", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem("veckokassen-auth") ?? "").user.id);
  const before = await stored();
  const other = await createAccount();
  await page.goto("about:blank");
  await page.goto(`#access_token=${other.token}&refresh_token=${other.refreshToken}&expires_in=3600&token_type=bearer&type=signup`);
  await expect(tabs(page)).toBeVisible();
  expect(await stored()).toBe(before);
});

test("BR-8-C bygget stoppas om nyckeln inte är den publika", () => {
  const build = () =>
    execFileSync("npx", ["vite", "build", "--outDir", test.info().outputPath("dist")], {
      env: { ...process.env, VITE_SUPABASE_KEY: "sb_secret_example" },
      stdio: "pipe",
    });
  expect(build).toThrow("VITE_SUPABASE_KEY must be the publishable key");
});

test("BR-8-C ett för långt lösenord får ett eget fel", async ({ page }) => {
  await openSignUp(page);
  await fillIn(page, newEmail(), "å".repeat(37));
  await page.getByRole("button", { name: "Skapa konto" }).click();
  await expect(page.getByRole("alert")).toHaveText("Lösenordet är för långt. Välj ett kortare.");
});

test("BR-8-C lösenordet har minst 10 tecken, i appen och i Supabase", async ({ page }) => {
  await openSignUp(page);
  await fillIn(page, newEmail(), "123456789");
  await page.getByRole("button", { name: "Skapa konto" }).click();
  await expect(page.getByRole("alert")).toHaveText("Lösenordet behöver minst 10 tecken.");
  const response = await callSupabase("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email: newEmail(), password: "123456789" }) });
  expect(response.status).toBe(422);
});

test("BR-8-C mobilens lösenordshanterare känner igen fälten", async ({ page }) => {
  await page.goto("");
  await expect(page.getByLabel("E-postadress")).toHaveAttribute("autocomplete", "username");
  await expect(page.getByLabel("Lösenord")).toHaveAttribute("autocomplete", "current-password");
  await openSignUp(page);
  await expect(page.getByLabel("E-postadress")).toHaveAttribute("autocomplete", "username");
  await expect(page.getByLabel("Lösenord")).toHaveAttribute("autocomplete", "new-password");
});

test("BR-8-C fel vid inloggning är lika för okänd adress och fel lösenord", async ({ page }) => {
  const { email } = await createAccount();
  for (const address of [email, newEmail()]) {
    await page.goto("");
    await fillIn(page, address, "fel lösenord här");
    await page.getByRole("button", { name: "Logga in" }).click();
    await expect(page.getByRole("alert")).toHaveText("Fel e-postadress eller lösenord.");
  }
});

test("BR-8-C fel när kontot redan finns säger inte att det finns", async ({ page }) => {
  const { email } = await createAccount();
  await openSignUp(page);
  await fillIn(page, email, password);
  await page.getByRole("button", { name: "Skapa konto" }).click();
  await expect(page.getByRole("alert")).toHaveText("Kontot gick inte att skapa. Kontrollera adressen. Har du redan ett konto kan du logga in.");
});

test("BR-8-C utan nät säger inloggningen vad som är fel", async ({ page, context }) => {
  await page.goto("");
  await fillIn(page, newEmail(), password);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Logga in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Vi når inte servern. Kontrollera nätet och försök igen.");
});

test("BR-8-C ett konto utan hushåll får ingen data från databasen", async () => {
  await createAccountWithHousehold();
  const { token } = await createAccount();
  for (const table of ["households", "members"]) {
    const response = await callSupabase(`/rest/v1/${table}`, {}, token);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
    expect((await callSupabase(`/rest/v1/${table}`)).status).toBe(401);
  }
});

test("BR-13-A inloggningen och sidan utan hushåll ser ut som senast godkända skärmbild, utan axe-fel", async ({ page }) => {
  const account = await createAccount();
  await page.goto("");
  await expect(page).toHaveScreenshot("sign-in.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await openSignUp(page);
  await fillIn(page, "anna@example.test", "kort");
  await page.getByRole("button", { name: "Skapa konto" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveScreenshot("sign-up-error.png");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await signIn(page, account);
  await expect(page).toHaveScreenshot("no-household.png", { mask: [page.getByTestId("account-id")] });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
