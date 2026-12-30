import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { acceptInvite, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, createHousehold, fillAndSignIn, newEmail, openTab, password, runSql, signIn, tabs } from "./accounts";
import { openBasket } from "./basket";
import { pressAndSave } from "./check-item";
import { chooseRecipe } from "./choose-recipe";
import { goTo, monday, title } from "./open-list";
import { skipWelcome } from "./skip-welcome";
import { answerStartTab } from "./start-tab";
import { showWholePage } from "./whole-page";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const members = (page: Page) => page.getByRole("list", { name: "Medlemmar" }).getByRole("listitem");
const invites = (page: Page) => page.getByRole("list", { name: "Inbjudningar som gäller" }).getByRole("listitem");
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
const openFamily = async (page: Page, account: { email: string }) => {
  await signIn(page, account);
  await openTab(page, "Hushåll");
  await expect(title(page)).toHaveText("Vårt hushåll");
};
/** The sheet stays open between two invites. */
const openInvites = async (page: Page) => {
  if (!(await page.getByRole("dialog").isVisible())) await press(page, "Bjud in någon");
};
const createInvite = async (page: Page) => {
  await openInvites(page);
  await press(page, "Bjud in");
};
/** What the person sends in a chat. */
const invite = async (page: Page) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await createInvite(page);
  const code = await page.getByTestId("invite-code").innerText();
  await press(page, "Dela länken");
  await expect(page.getByText("Länken och koden är kopierade. Klistra in dem i en chatt.")).toBeVisible();
  const message = await page.evaluate(() => navigator.clipboard.readText());
  expect(message).toContain(code);
  const [link = ""] = /https?:\S+/.exec(message) ?? [];
  return { code, link };
};
const join = async (page: Page, code: string) => {
  await page.getByLabel("Kod").fill(code);
  await press(page, "Gå med i hushållet");
};
/** Its own window, with its own storage. */
const newPhone = async (browser: Browser) => (await browser.newContext()).newPage();

test("BR-8-A den som får länken skapar ett konto, går med och ser samma recept, vecka och lista", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g potatis", "salt"]);
  await page.clock.setFixedTime(monday);
  await openFamily(page, account);
  await expect(members(page)).toHaveText(["Vuxen 1Du, ägare"]);
  const { code, link } = await invite(page);

  const phone = await newPhone(browser);
  const requests: string[] = [];
  phone.on("request", (request) => requests.push(request.url()));
  await phone.clock.setFixedTime(monday);
  await phone.goto(link);
  await expect(phone.getByText("Du är inbjuden till ett hushåll. Skapa ett konto eller logga in, så kommer du tillbaka till inbjudan.")).toBeVisible();
  await expect(title(phone)).toHaveText("Skapa konto");
  await phone.reload();
  await phone.getByLabel("E-postadress").fill(newEmail());
  await phone.getByLabel("Lösenord").fill(password);
  await press(phone, "Skapa konto");
  await expect(phone.getByLabel("Kod")).toHaveValue(code);
  await press(phone, "Gå med i hushållet");
  await skipWelcome(phone);
  await answerStartTab(phone, "Hem");
  await expect(tabs(phone)).toBeVisible();
  await expect(phone).toHaveURL(/\/veckokassen\/$/);
  // The code is never sent to the server that has the page.
  expect(requests.filter((url) => url.includes(code))).toEqual([]);

  await phone.getByRole("button", { name: "Ändra" }).click();
  await goTo(phone, "Byt recept");
  await expect(phone.getByText("1 av 7 valda")).toBeVisible();
  await goTo(phone, "Till inköpslistan");
  await pressAndSave(phone, "salt");
  await page.reload();
  // The text of the closed menu comes after.
  await expect(members(page)).toHaveText(["Vuxen 1Du, ägare", /^Vuxen 2/]);
  await expect(invites(page)).toHaveCount(0);
  await openTab(page, "Lista");
  await openBasket(page);
  await expect(page.getByRole("checkbox", { name: "salt" })).toBeChecked();
});

test("BR-8-A koden går att skriva in för den som öppnade länken utanför appen", async ({ page, browser }) => {
  await openFamily(page, await createAccountWithHousehold());
  const { code } = await invite(page);
  const phone = await newPhone(browser);
  await signIn(phone, await createAccount());
  await expect(phone.getByLabel("Kod")).toHaveValue("");
  await join(phone, code.toLowerCase().replace("-", " "));
  await skipWelcome(phone);
  await answerStartTab(phone, "Hem");
  await expect(tabs(phone)).toBeVisible();
});

test("BR-8-A en okänd, återkallad, använd eller för gammal inbjudan stoppas med en förklaring", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await openFamily(page, account);
  const revoked = await invite(page);
  await press(page, "Återkalla");
  await expect(page.getByText("Inbjudan är återkallad.")).toBeVisible();
  await expect(invites(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Bjud in", exact: true })).toBeFocused();

  const phone = await newPhone(browser);
  await signIn(phone, await createAccount());
  const expectRefusal = async (code: string, reason: string) => {
    await join(phone, code);
    await expect(phone.getByRole("alert")).toHaveText(reason);
    await expect(phone.getByLabel("Kod")).toHaveValue(code);
  };
  await expectRefusal("", "Skriv koden som du har fått.");
  await expectRefusal("00000-00000", "Koden stämmer inte. Kontrollera den och försök igen.");
  await expectRefusal(revoked.code, "Inbjudan är återkallad. Be om en ny.");

  const old = await invite(page);
  runSql(`update public.invites set expires_at = now() where household_id = (select household_id from public.members where user_id = '${account.id}')`);
  await expectRefusal(old.code, "Inbjudan är för gammal. Be om en ny.");
  await page.reload();
  await expect(invites(page)).toHaveCount(0);

  const used = await invite(page);
  const first = await newPhone(browser);
  await signIn(first, await createAccount());
  await join(first, used.code);
  await skipWelcome(first);
  await answerStartTab(first, "Hem");
  await expect(tabs(first)).toBeVisible();
  await expectRefusal(used.code, "Inbjudan är redan använd. Be om en ny.");

  for (let tries = 5; tries <= 10; tries += 1) await expectRefusal("00000-00000", "Koden stämmer inte. Kontrollera den och försök igen.");
  await expectRefusal("00000-00000", "Det blev för många försök. Vänta en timme och försök igen.");
});

test("BR-8-A den som redan har ett hushåll får veta det, och inbjudan går fortfarande att använda", async ({ page }) => {
  await openFamily(page, await createAccountWithHousehold());
  const { link } = await invite(page);
  await page.goto("about:blank");
  await page.goto(link);
  await expect(title(page)).toHaveText("Du har redan ett hushåll");
  await expect(page.getByText("Ett konto kan bara vara med i ett hushåll.", { exact: true })).toBeVisible();
  await expectNoAxeErrors(page);
  await goTo(page, "Till Hem");
  await expect(title(page)).toHaveText("Vad vill ni äta i veckan?");
  await openTab(page, "Hushåll");
  await openInvites(page);
  await expect(invites(page)).toHaveCount(1);
  // Only the database's hash is left, so the code cannot be shown again.
  await expect(page.getByTestId("invite-code")).toHaveCount(0);
});

test("BR-8-A den som redan har gått med i ett annat hushåll får veta att koden inte användes", async ({ page, browser }) => {
  await openFamily(page, await createAccountWithHousehold());
  const { code } = await invite(page);
  const phone = await newPhone(browser);
  const account = await createAccount();
  await signIn(phone, account);
  await expect(phone.getByLabel("Kod")).toBeVisible();
  createHousehold(account);
  await join(phone, code);
  await expect(phone.getByRole("alert")).toHaveText("Ditt konto har redan ett hushåll, så koden användes inte. Tryck på Försök igen för att öppna det.");
});

test("BR-8-A en ny länk i samma flik ersätter den gamla koden", async ({ page }) => {
  await signIn(page, await createAccount());
  await page.goto("inbjudan#00000-00000");
  await press(page, "Gå med i hushållet");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.goto("inbjudan#7KQ2M-XR4TB");
  await expect(page.getByLabel("Kod")).toHaveValue("7KQ2M-XR4TB");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-8-A den som återkallar en inbjudan som just har använts får veta det och ser den nya medlemmen", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openFamily(page, account);
  const { code } = await invite(page);
  await acceptInvite(await createAccount(), code);
  await press(page, "Återkalla");
  await expect(page.getByRole("alert")).toHaveText("Inbjudan hann användas, så den gick inte att återkalla.");
  await expect(members(page)).toHaveCount(2);
  await expect(invites(page)).toHaveCount(0);
});

test("BR-8-A koden visas även när hushållet inte går att hämta igen", async ({ page }) => {
  await openFamily(page, await createAccountWithHousehold());
  await expect(members(page)).toHaveCount(1);
  await page.route("**/rest/v1/members*", (route) => route.fulfill({ status: 400 }));
  await createInvite(page);
  await expect(page.getByTestId("invite-code")).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByRole("alert")).toHaveText("Vi når inte hushållet. Kontrollera nätet och försök igen.");
  await expect(page.getByTestId("invite-code")).toBeVisible();
  // It loads the app again, and then the code is gone.
  await expect(page.getByRole("button", { name: "Försök igen" })).toHaveCount(0);
});

test("BR-8-A mobilens egen delning används när den finns, och att stänga den är inget fel", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.share = async (data) => {
      document.title = data?.text ?? "";
      throw new DOMException("closed", "AbortError");
    };
  });
  await openFamily(page, await createAccountWithHousehold());
  await createInvite(page);
  await press(page, "Dela länken");
  await expect(page).toHaveTitle(/\/veckokassen\/inbjudan#[0-9A-Z]{5}-[0-9A-Z]{5}/);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("BR-8-A utan nät säger appen att inbjudan inte skapades eller återkallades, och att det inte gick att gå med", async ({ page, context, browser }) => {
  await openFamily(page, await createAccountWithHousehold());
  await createInvite(page);
  await expect(invites(page)).toHaveCount(1);
  await context.setOffline(true);
  await createInvite(page);
  await expect(page.getByRole("alert")).toHaveText("Inbjudan skapades inte. Kontrollera nätet och försök igen.");
  await press(page, "Återkalla");
  await expect(page.getByRole("alert")).toHaveText("Inbjudan återkallades inte. Kontrollera nätet och försök igen.");
  await expect(invites(page)).toHaveCount(1);

  const phone = await newPhone(browser);
  await signIn(phone, await createAccount());
  // Without this the net can be gone before the app knows that the account has no household.
  await expect(phone.getByLabel("Kod")).toBeVisible();
  await phone.context().setOffline(true);
  await join(phone, "00000-00000");
  await expect(phone.getByRole("alert")).toHaveText("Vi når inte servern. Kontrollera nätet och försök igen.");
});

test("BR-8-A den som gick med fast svaret försvann kommer in vid nästa försök", async ({ page, browser }) => {
  await openFamily(page, await createAccountWithHousehold());
  const { code } = await invite(page);
  const phone = await newPhone(browser);
  await signIn(phone, await createAccount());
  await phone.route("**/rpc/accept_invite", async (route) => {
    await route.fetch();
    await route.fulfill({ status: 500 });
  });
  await join(phone, code);
  await expect(phone.getByRole("alert")).toHaveText("Vi når inte servern. Kontrollera nätet och försök igen.");
  await phone.unroute("**/rpc/accept_invite");
  await press(phone, "Gå med i hushållet");
  await skipWelcome(phone);
  await answerStartTab(phone, "Hem");
  await expect(tabs(phone)).toBeVisible();
});

test("BR-8-A när hushållet inte går att nå säger skärmen det", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account);
  await page.route("**/rest/v1/invites*", (route) => route.fulfill({ status: 400 }));
  await openTab(page, "Hushåll");
  await expect(page.getByRole("alert")).toHaveText("Vi når inte hushållet. Kontrollera nätet och försök igen.");
  await page.unroute("**/rest/v1/invites*");
  await press(page, "Försök igen");
  await expect(members(page)).toHaveCount(1);
});

test("BR-13-A Vårt hushåll och sidan för den inbjudna ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await createAccountInHouseholdOf(account);
  runSql(`insert into public.members (household_id, age_group, portion_factor) select household_id, 'child_1_3', 0.4 from public.members where user_id = '${account.id}'`);
  await openFamily(page, account);
  await expect(members(page)).toHaveText(["Vuxen 1Du, ägare", /^Vuxen 2/, "Barn, 1-3 årInget konto"]);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(page.getByText("Kommer efter två veckor")).toBeVisible();
  await expect(page.getByText("Kommer när ni bockar av")).toBeVisible();
  await showWholePage(page);
  await expect(page).toHaveScreenshot("family.png", { mask: [page.getByText(/^Version /)] });
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await createInvite(page);
  await expect(page.getByTestId("invite-code")).toBeVisible();
  await expect(page).toHaveScreenshot("invites.png", { mask: [page.getByTestId("invite-code"), page.getByText(/^Gäller till/)] });
  await expectNoAxeErrors(page);

  const phone = await newPhone(browser);
  await phone.goto("inbjudan#7KQ2M-XR4TB");
  await expect(phone).toHaveScreenshot("invited.png");
  await expectNoAxeErrors(phone);
  await press(phone, "Logga in");
  await fillAndSignIn(phone, await createAccount());
  await expect(phone.getByLabel("Kod")).toHaveValue("7KQ2M-XR4TB");
  await expectNoAxeErrors(phone);
  for (const screen of [page, phone]) {
    await screen.setViewportSize({ width: 360, height: 740 });
    expect(await screen.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    for (const target of await screen.locator("button:visible, a, input").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
});
