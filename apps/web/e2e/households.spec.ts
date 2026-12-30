import { type Browser, expect, type Page, test } from "@playwright/test";
import { type Account, acceptInvite, callFunction, callSupabase, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, createHousehold, fillAndSignIn, letRunApp, newEmail, password, runSql, signIn, tabs } from "./accounts";
import { goTo, title } from "./open-list";
import { skipGuide } from "./skip-guide";
import { answerStartTab } from "./start-tab";
import { expectToWorkOnPhones } from "./works-on-phones";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const households = (page: Page) => page.getByRole("list", { name: "Hushåll", exact: true }).getByRole("listitem");
const invites = (page: Page) => page.getByRole("list", { name: "Inbjudningar som gäller" }).getByRole("listitem");
const members = (page: Page) => page.getByRole("list", { name: "Medlemmar" }).getByRole("listitem");
const createRunner = async () => {
  const account = await createAccountWithHousehold();
  letRunApp(account);
  return account;
};
const openHouseholds = async (page: Page, account: Account) => {
  await signIn(page, account, "profil");
  await goTo(page, "Hushåll i appen");
  await expect(title(page)).toHaveText("Hushåll i appen");
};
/** What the person sends in a chat. */
const invite = async (page: Page) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await press(page, "Bjud in ett nytt hushåll");
  await press(page, "Bjud in");
  const code = await page.getByTestId("invite-code").innerText();
  await press(page, "Dela länken");
  await expect(page.getByText("Länken och koden är kopierade. Klistra in dem i en chatt.")).toBeVisible();
  const [link = ""] = /https?:\S+/.exec(await page.evaluate(() => navigator.clipboard.readText())) ?? [];
  return { code, link };
};
const start = async (page: Page, name: string) => {
  await page.getByLabel("Vad ska hushållet heta?").fill(name);
  await press(page, "Starta hushållet");
};
/** An invite starts with a new account. */
const openInvite = async (page: Page, account: { email: string }, link: string) => {
  await page.goto(link);
  await press(page, "Logga in");
  await fillAndSignIn(page, account);
};
const newPhone = async (browser: Browser) => (await browser.newContext()).newPage();
const newCode = async (runner: Account) => (await callFunction("create_household_invite", runner)).code;
/** The database is shared by all tests, so each household has a name of its own. */
const newName = () => `Familjen ${newEmail().slice(0, 8)}`;

test("BR-21-A den som får länken skapar ett konto, ger hushållet ett namn, blir ägare och bjuder in sin familj", async ({ page, browser }) => {
  await openHouseholds(page, await createRunner());
  const { code, link } = await invite(page);
  const phone = await newPhone(browser);
  const requests: string[] = [];
  phone.on("request", (request) => requests.push(request.url()));
  await phone.goto(link);
  await expect(title(phone)).toHaveText("Skapa konto");
  await expect(phone.getByText("Du är inbjuden att starta ett eget hushåll. Skapa ett konto eller logga in, så kommer du tillbaka till inbjudan.")).toBeVisible();
  await phone.getByLabel("E-postadress").fill(newEmail());
  await phone.getByLabel("Lösenord").fill(password);
  await press(phone, "Skapa konto");
  await expect(title(phone)).toHaveText("Starta ert hushåll");
  await expect(phone.getByLabel("Kod")).toHaveValue(code);
  await press(phone, "Starta hushållet");
  await expect(phone.getByRole("alert")).toHaveText("Skriv vad hushållet ska heta.");
  const name = newName();
  await start(phone, name);
  await answerStartTab(phone, "Hem");
  await expect(title(phone)).toHaveText("Vilka är ni?");
  await expect(phone).toHaveURL(/\/veckokassen\/$/);
  await skipGuide(phone);
  await expect(tabs(phone)).toBeVisible();
  // The code is never sent to the server that has the page.
  expect(requests.filter((url) => url.includes(code))).toEqual([]);

  await phone.goto("familj");
  await expect(title(phone)).toHaveText(name);
  await expect(members(phone)).toHaveText(["Vuxen 1Du, ägare"]);
  await press(phone, "Bjud in någon");
  await press(phone, "Bjud in");
  await acceptInvite(await createAccount(), await phone.getByTestId("invite-code").innerText());

  await page.reload();
  await expect(households(page).filter({ hasText: name })).toHaveText(`${name}2 personerBara uppskattade priser`);
  await press(page, "Bjud in ett nytt hushåll");
  await expect(page.getByRole("dialog")).toBeVisible();
  // It is used, so it is not in the list of those that work.
  await expect(page.getByTestId("invite-code")).toHaveCount(0);
});

test("BR-21-A koden går att skriva in, och då frågar appen vad hushållet ska heta", async ({ page }) => {
  const code = await newCode(await createRunner());
  await signIn(page, await createAccount(), "");
  await page.getByLabel("Kod").fill(code.toLowerCase());
  await press(page, "Gå med i hushållet");
  await expect(title(page)).toHaveText("Starta ert hushåll");
  await expect(page.getByLabel("Vad ska hushållet heta?")).toBeFocused();
  const name = newName();
  await start(page, name);
  await answerStartTab(page, "Hem");
  await skipGuide(page);
  // The answer is saved.
  await expect(tabs(page)).toBeVisible();
  await page.goto("familj");
  await expect(title(page)).toHaveText(name);
});

test("BR-21-A en återkallad eller använd inbjudan stoppas, och en vanlig ger inget nytt hushåll", async ({ page, browser }) => {
  const runner = await createRunner();
  await openHouseholds(page, runner);
  const { code, link } = await invite(page);
  const mine = invites(page).filter({ has: page.getByTestId("invite-code") });
  await mine.getByRole("button", { name: "Återkalla" }).click();
  await expect(page.getByText("Inbjudan är återkallad.")).toBeVisible();
  await expect(mine).toHaveCount(0);

  const used = await newCode(runner);
  await callFunction("create_household", await createAccount(), { code: used, name: newName() });
  const { code: family } = await callFunction("create_invite", runner);
  const phone = await newPhone(browser);
  await openInvite(phone, await createAccount(), link);
  await expect(phone.getByLabel("Kod")).toHaveValue(code);
  for (const [wrong, reason] of [
    ["", "Skriv koden som du har fått."],
    [code, "Inbjudan är återkallad. Be om en ny."],
    [used, "Inbjudan är redan använd. Be om en ny."],
    [family, "Koden stämmer inte. Kontrollera den och försök igen."],
  ] as const) {
    await phone.getByLabel("Kod").fill(wrong);
    await start(phone, "Familjen Al");
    await expect(phone.getByRole("alert")).toHaveText(reason);
  }
});

test("BR-21-A den som har startat hushållet fast svaret försvann kommer in vid nästa försök", async ({ page }) => {
  const code = await newCode(await createRunner());
  await openInvite(page, await createAccount(), `nytt-hushall#${code}`);
  await page.route("**/rpc/create_household", async (route) => {
    await route.fetch();
    await route.fulfill({ status: 500 });
  });
  await start(page, newName());
  await expect(page.getByRole("alert")).toHaveText("Vi når inte servern. Kontrollera nätet och försök igen.");
  await page.unroute("**/rpc/create_household");
  await press(page, "Starta hushållet");
  await answerStartTab(page, "Hem");
  await skipGuide(page);
  await expect(tabs(page)).toBeVisible();
});

test("BR-21-A den som redan har ett hushåll får veta det när länken öppnas", async ({ page }) => {
  await openInvite(page, await createAccountWithHousehold(), "nytt-hushall#00000-00000");
  await expect(title(page)).toHaveText("Du har redan ett hushåll");
});

test("BR-21-A den som har fått ett hushåll på en annan mobil kommer till det", async ({ page }) => {
  const account = await createAccount();
  await openInvite(page, account, "nytt-hushall#00000-00000");
  await expect(title(page)).toHaveText("Starta ert hushåll");
  createHousehold(account);
  await start(page, "Familjen Al");
  await expect(page.getByRole("alert")).toHaveText("Ditt konto har redan ett hushåll, så koden användes inte. Tryck på Försök igen för att öppna det.");
  await press(page, "Försök igen");
  await expect(title(page)).toHaveText("Du har redan ett hushåll");
});

test("BR-21-A ägaren byter namn på hushållet, och de andra i det ser namnet", async ({ page, browser }) => {
  const owner = await createAccountWithHousehold();
  const other = await createAccountInHouseholdOf(owner);
  await signIn(page, owner, "familj");
  await expect(title(page)).toHaveText("Vårt hushåll");
  await press(page, "Byt namn på hushållet");
  const name = page.getByLabel("Vad ska hushållet heta?");
  await expect(name).toHaveValue("Vårt hushåll");
  await name.fill("  ");
  await press(page, "Spara");
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText("Skriv vad hushållet ska heta.");
  await expectToWorkOnPhones(page);
  await name.fill(" Familjen Ek ");
  await press(page, "Spara");
  await expect(title(page)).toHaveText("Familjen Ek");
  await expect(page.getByText("Hushållet heter Familjen Ek nu.")).toBeVisible();

  await page.context().setOffline(true);
  await press(page, "Byt namn på hushållet");
  await name.fill("Familjen Al");
  await press(page, "Spara");
  await expect(page.getByText("Namnet sparades inte. Kontrollera nätet och försök igen.")).toBeVisible();
  await expect(title(page)).toHaveText("Familjen Ek");

  const phone = await newPhone(browser);
  await signIn(phone, other, "familj");
  await expect(title(phone)).toHaveText("Familjen Ek");
  await expect(phone.getByRole("button", { name: "Byt namn på hushållet" })).toHaveCount(0);
});

test("BR-21-C bara den som driver appen ser och öppnar Hushåll i appen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const asked = page.waitForResponse("**/rpc/runs_app");
  await signIn(page, account, "profil");
  await asked;
  await expect(page.getByLabel("Namn")).toBeVisible();
  await expect(page.getByRole("link", { name: "Hushåll i appen" })).toHaveCount(0);
  await page.goto("profil/hushall");
  await expect(page.getByText("Den här sidan är bara för den som driver appen.")).toBeVisible();
  await expect(households(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Bjud in ett nytt hushåll" })).toHaveCount(0);
  for (const name of ["households_in_app", "create_household_invite"]) expect((await callSupabase(`/rest/v1/rpc/${name}`, { method: "POST" }, account.token)).status).toBe(403);
});

test("BR-21-C den som inte längre driver appen ser inte hushållen när appen visas igen", async ({ page }) => {
  const runner = await createRunner();
  await openHouseholds(page, runner);
  await expect(households(page).first()).toBeVisible();
  runSql(`delete from private.app_runners where user_id = '${runner.id}'`);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByText("Den här sidan är bara för den som driver appen.")).toBeVisible();
  await expect(households(page)).toHaveCount(0);
});

test("BR-21-C utan nät säger Hushåll i appen det", async ({ page, context }) => {
  await signIn(page, await createRunner(), "profil");
  const link = page.getByRole("link", { name: "Hushåll i appen" });
  await expect(link).toBeVisible();
  await context.setOffline(true);
  await link.click();
  await expect(page.getByRole("alert")).toHaveText("Vi når inte hushållen. Kontrollera nätet och försök igen.");
});

const usage = { primat: { pricesAt: "2020-12-28T04:12:00Z", priceRows: 1500, refusedStatus: null }, receptApi: { calls: 12, refusedStatus: null }, storesWaiting: 1, searchesLeft: 120 };
const usageRows = (page: Page) => page.getByRole("list", { name: "Räcker dagens hämtningar?" }).getByRole("listitem");

test("BR-21-D den som driver appen ser om dagens rader och anrop räcker, och om en källa har sagt nej", async ({ page }) => {
  await openHouseholds(page, await createRunner());
  await expect(usageRows(page)).toHaveText([/^Butikernas priser/, /^Butiker som väntar på kampanjer\d+ butik/, /^Varor kvar att söka/, /^Recept från ReceptAPI\d+ av 90 anrop i dag/]);
  await page.route("**/rpc/api_usage", (route) => route.fulfill({ json: { ...usage, primat: { ...usage.primat, refusedStatus: 429 }, receptApi: { calls: 0, refusedStatus: 401 } } }));
  await page.reload();
  const refused = (code: number) => `Har sagt nej med svarskoden ${code}, så vi frågar inte mer. Se docs/SETUP.md.`;
  await expect(usageRows(page)).toHaveText([new RegExp(`^Butikernas priser28 dec.*rader\\. ${refused(429)}$`), "Butiker som väntar på kampanjer1 butik", "Varor kvar att söka120 sökningar, utöver receptens egna varor", `Recept från ReceptAPI0 av 90 anrop i dag. ${refused(401)}`]);

  // The rest works without them.
  await page.route("**/rpc/api_usage", (route) => route.fulfill({ status: 400 }));
  await page.reload();
  await expect(page.getByRole("alert")).toHaveText("Vi når inte siffrorna just nu.");
  await expect(households(page).first()).toBeVisible();
});

test("BR-13-A Hushåll i appen och Starta ert hushåll ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page, browser }) => {
  const runner = await createRunner();
  runSql(`insert into public.members (household_id, age_group, portion_factor) select household_id, 'child_1_3', 0.4 from public.members where user_id = '${runner.id}'`);
  // The other tests have households and invites too.
  await page.route("**/rpc/households_in_app", (route) =>
    route.fulfill({
      json: [
        { id: "1", name: "Vårt hushåll", people: 3, hasStorePrices: true },
        { id: "2", name: "Familjen Exempel", people: 1, hasStorePrices: false },
      ],
    }),
  );
  await page.route("**/rest/v1/household_invites?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/api_usage", (route) => route.fulfill({ json: usage }));
  await signIn(page, runner, "profil");
  await expect(page.getByRole("link", { name: "Hushåll i appen" })).toBeVisible();
  await expect(page).toHaveScreenshot("profile.png");
  await goTo(page, "Hushåll i appen");
  await expect(households(page)).toHaveText(["Vårt hushåll3 personerButikernas priser", "Familjen Exempel1 personBara uppskattade priser"]);
  await expect(usageRows(page).first()).toHaveText(/^Butikernas priser28 dec\. 1\s500 av 1\s900 rader$/);
  await expect(page).toHaveScreenshot("households.png", { fullPage: true });
  await expectToWorkOnPhones(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await press(page, "Bjud in ett nytt hushåll");
  await press(page, "Bjud in");
  await expect(page.getByTestId("invite-code")).toBeVisible();
  await expect(page).toHaveScreenshot("invites.png", { mask: [page.getByTestId("invite-code"), page.getByText(/^Gäller till/)] });
  await expectToWorkOnPhones(page);

  const phone = await newPhone(browser);
  await openInvite(phone, await createAccount(), "nytt-hushall#7KQ2M-XR4TB");
  await expect(title(phone)).toHaveText("Starta ert hushåll");
  await expect(phone).toHaveScreenshot("start.png");
  await expectToWorkOnPhones(phone);
});
