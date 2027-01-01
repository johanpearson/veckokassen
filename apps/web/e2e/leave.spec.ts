import { type Browser, expect, type Page, test } from "@playwright/test";
import { acceptInvite, type Account, callSupabase, createAccount, createAccountInHouseholdOf, createAccountWithHousehold, openTab, password, runSql, signIn } from "./accounts";
import { call, chooseRecipe } from "./choose-recipe";
import { listening } from "./listening";
import { goTo, monday, openListOnAnotherPhone, title } from "./open-list";
import { expectToWorkOnPhones } from "./works-on-phones";

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const members = (page: Page) => page.getByRole("list", { name: "Medlemmar" }).getByRole("listitem");
const dialog = (page: Page, name: string) => page.getByRole("dialog", { name });
const confirm = (page: Page, question: string, answer: string) => dialog(page, question).getByRole("button", { name: answer, exact: true }).click();
const nameOf = (account: Account, name: string) => call(account, "rpc/save_my_name", { name });
const createInvite = async ({ token }: Account): Promise<string> => (await (await callSupabase("/rest/v1/rpc/create_invite", { method: "POST" }, token)).json()).code;
const auth = (path: string, { email }: { email: string }) => callSupabase(`/auth/v1/${path}`, { method: "POST", body: JSON.stringify({ email, password }) });
const openLeave = async (page: Page) => {
  await press(page, "Lämna hushållet eller radera kontot");
  await expect(dialog(page, "Lämna eller radera")).toBeVisible();
};
const choose = (page: Page, name: string) => dialog(page, "Lämna eller radera").getByRole("button", { name }).click();
const openMember = async (page: Page, name: string) => page.getByRole("button", { name: `Mer för ${name}` }).click();
const chooseForSam = async (page: Page, choice: string) => {
  await openMember(page, "Sam");
  await dialog(page, "Sam").getByRole("button", { name: choice }).click();
};
const savedOnPhone = (page: Page) => page.evaluate(() => Object.keys(localStorage).sort());
/** Tries again, since the app can be starting again. */
const expectOnlySaved = (page: Page, names: string[]) => expect(async () => expect(await savedOnPhone(page)).toEqual(names)).toPass();
const expectNoHousehold = (page: Page) => expect(title(page)).toHaveText("Inget hushåll än");
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

/** Alex owns the household and Sam is a member. */
async function createFamily() {
  const owner = await createAccountWithHousehold();
  const member = await createAccountInHouseholdOf(owner);
  await Promise.all([nameOf(owner, "Alex"), nameOf(member, "Sam")]);
  return { owner, member };
}
/** Sam has the list with drakfrukt open, and it is saved on the phone. */
async function openSavedList(browser: Browser) {
  const { owner, member } = await createFamily();
  await chooseRecipe(owner, "Aaa ett", ["600 g drakfrukt"]);
  const phone = await openListOnAnotherPhone(browser, member);
  await expect(phone.getByRole("checkbox", { name: "drakfrukt" })).toBeVisible();
  return { owner, member, phone };
}
const openOnPhone = async (browser: Browser, account: Account, path: string) => {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, account, path);
  return page;
};

test("BR-19-B en medlem lämnar hushållet, och varken appen eller mobilen har kvar något", async ({ page, browser }) => {
  const { owner, phone } = await openSavedList(browser);
  expect(await savedOnPhone(phone)).toContain("veckokassen-list");
  await phone.evaluate(() => localStorage.setItem("veckokassen-swapped-out", "{}"));
  await openTab(phone, "Hushåll");
  await goTo(phone, "Min profil");
  await openLeave(phone);
  await choose(phone, "Lämna hushållet");
  await expect(dialog(phone, "Lämna hushållet?")).toContainText("Du ser inte längre hushållets recept, veckor och listor. De andra har dem kvar.");
  await confirm(phone, "Lämna hushållet?", "Avbryt");
  await openLeave(phone);
  await choose(phone, "Lämna hushållet");
  await confirm(phone, "Lämna hushållet?", "Lämna hushållet");
  await expectNoHousehold(phone);
  await expectOnlySaved(phone, ["veckokassen-auth"]);

  await signIn(page, owner, "familj");
  await expect(members(page)).toHaveText(["AlexDu, ägare"]);
});

test("BR-19-B ägaren tar bort en medlem, vars öppna lista försvinner direkt", async ({ page, browser }) => {
  const { owner, member } = await createFamily();
  await chooseRecipe(owner, "Aaa ett", ["600 g drakfrukt"]);
  const phone = await openOnPhone(browser, member, "");
  await phone.clock.setFixedTime(monday);
  const isListening = listening(phone);
  await openTab(phone, "Lista");
  await isListening;
  await expect(phone.getByRole("checkbox", { name: "drakfrukt" })).toBeVisible();

  await signIn(page, owner, "familj");
  await press(page, "Bjud in någon");
  await press(page, "Bjud in");
  await expect(page.getByTestId("invite-code")).toBeVisible();
  await press(page, "Stäng");
  await expect(page.getByRole("button", { name: "Mer för Alex" })).toHaveCount(0);
  await chooseForSam(page, "Ta bort ur hushållet");
  await expect(dialog(page, "Ta bort Sam ur hushållet?")).toContainText("Inbjudningar som ingen har använt slutar gälla.");
  await confirm(page, "Ta bort Sam ur hushållet?", "Ta bort");
  await expect(page.getByText("Sam är borttagen ur hushållet.")).toBeVisible();
  await expect(members(page)).toHaveText(["AlexDu, ägare"]);
  await expect(page.getByTestId("invite-code")).toHaveCount(0);

  await expectNoHousehold(phone);
  await expectOnlySaved(phone, ["veckokassen-auth"]);
});

test("BR-19-B den som togs bort medan mobilen var utan nät mister det sparade när nätet är tillbaka", async ({ browser }) => {
  const { member, phone } = await openSavedList(browser);
  await openTab(phone, "Recept");
  await phone.context().setOffline(true);
  runSql(`delete from public.members where user_id = '${member.id}'`);
  await comeBack(phone);
  expect(await savedOnPhone(phone)).toContain("veckokassen-list");
  await phone.context().setOffline(false);
  await expectNoHousehold(phone);
  await expectOnlySaved(phone, ["veckokassen-auth"]);
});

test("BR-19-B en lista som hämtas när appen upptäcker att hushållet är borta sparas inte", async ({ page }) => {
  let answer = () => {};
  const isAnswered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/own_items*", async (route) => {
    await isAnswered;
    await route.continue();
  });
  await signIn(page, await createAccount(), "");
  await expectNoHousehold(page);
  const answered = page.waitForResponse("**/rest/v1/own_items*");
  answer();
  await (await answered).finished();
  // Time for the app to save it, since nothing shows that it did not.
  await page.waitForTimeout(500);
  expect(await savedOnPhone(page)).toEqual(["veckokassen-auth"]);
});

test("BR-19-B den som har bytt hushåll på en annan mobil ser inte det förra hushållets lista här", async ({ browser }) => {
  const { member, phone } = await openSavedList(browser);
  await openTab(phone, "Recept");
  await call(member, "rpc/leave_household", { and_delete_it: false });
  await acceptInvite(member, await createInvite(await createAccountWithHousehold()));
  await comeBack(phone);
  await expect(title(phone)).toContainText("Välkommen till");
  expect(await phone.evaluate(() => localStorage.getItem("veckokassen-list") ?? "")).not.toContain("drakfrukt");
});

test("BR-19-B det som väntar på mobilen skickas inte till ett annat hushåll", async ({ browser }) => {
  const { member, phone } = await openSavedList(browser);
  await phone.context().setOffline(true);
  await phone.getByRole("checkbox", { name: "drakfrukt" }).click();
  const other = await createAccountWithHousehold();
  await call(member, "rpc/leave_household", { and_delete_it: false });
  await acceptInvite(member, await createInvite(other));
  // The app is closed, and opened again with a network.
  await phone.goto("about:blank");
  await phone.context().setOffline(false);
  const isSent = phone.waitForRequest((request) => request.url().includes("checked_items") && request.method() === "POST", { timeout: 3000 }).catch(() => "nothing");
  await phone.goto("http://localhost:4173/veckokassen/");
  await expect(title(phone)).toContainText("Välkommen till");
  expect(await isSent).toBe("nothing");
});

test("BR-19-C försvinner svaret säger appen att det kan vara gjort, och tar reda på det", async ({ page }) => {
  const { member } = await createFamily();
  await signIn(page, member, "profil");
  await page.route("**/rpc/leave_household", async (route) => {
    await route.fetch();
    await route.fulfill({ status: 500 });
  });
  await openLeave(page);
  await choose(page, "Lämna hushållet");
  await confirm(page, "Lämna hushållet?", "Lämna hushållet");
  await expect(dialog(page, "Lämna hushållet?")).toContainText("Vi fick inget svar, så det kan ändå vara gjort. Försök igen.");
  await confirm(page, "Lämna hushållet?", "Avbryt");
  await expectNoHousehold(page);
});

test("BR-19-C har inloggningen avslutats från en annan enhet säger appen att kontot är kvar", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account, "profil");
  await openLeave(page);
  await choose(page, "Radera mitt konto");
  runSql(`delete from auth.sessions where user_id = '${account.id}'`);
  await confirm(page, "Radera kontot och hushållet?", "Radera");
  await expect(dialog(page, "Radera kontot och hushållet?")).toContainText("Inget har hänt, för inloggningen har gått ut.");
  expect((await auth("token?grant_type=password", account)).status).toBe(200);
});

test("BR-19-C ägaren gör någon annan till ägare och kan sedan lämna", async ({ page }) => {
  const { owner } = await createFamily();
  await signIn(page, owner, "profil");
  await openLeave(page);
  await expect(dialog(page, "Lämna eller radera")).toContainText("Du är ägare. Gör först någon annan till ägare, sedan kan du lämna hushållet eller radera kontot.");
  await expect(page.getByRole("button", { name: "Radera mitt konto" })).toHaveCount(0);
  await goTo(page, "Välj ny ägare");
  await chooseForSam(page, "Gör till ägare");
  await confirm(page, "Göra Sam till ägare?", "Gör till ägare");
  await expect(page.getByText("Sam är ägare nu.")).toBeVisible();
  await expect(members(page)).toHaveText(["SamÄgare", "AlexDu"]);
  await expect(page.getByRole("button", { name: /^Mer för/ })).toHaveCount(0);
  await goTo(page, "Min profil");
  await openLeave(page);
  await choose(page, "Lämna hushållet");
  await confirm(page, "Lämna hushållet?", "Lämna hushållet");
  await expectNoHousehold(page);
});

test("BR-19-C den som är ensam läser att hushållet också raderas, och kan sedan skapa ett nytt konto med samma adress", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["600 g drakfrukt"]);
  await signIn(page, account, "profil");
  await openLeave(page);
  await choose(page, "Radera mitt konto");
  const question = dialog(page, "Radera kontot och hushållet?");
  await expect(question).toContainText("Du är ensam i hushållet, så även det raderas, med alla recept, veckor och listor.");
  await expect(question).toContainText("Det går inte att ångra.");
  await question.getByRole("button", { name: "Radera", exact: true }).click();
  await expect(title(page)).toHaveText("Logga in");
  await expectOnlySaved(page, []);
  expect((await auth("token?grant_type=password", account)).status).toBe(400);

  const again = await auth("signup", account);
  expect(again.status).toBe(200);
  const { access_token: token }: { access_token: string } = await again.json();
  expect(await (await callSupabase("/rest/v1/recipes?select=title&household_id=not.is.null", {}, token)).json()).toEqual([]);
});

test("BR-19-C en medlem raderar sitt konto, och hushållet är kvar för de andra", async ({ page, browser }) => {
  const { owner, member } = await createFamily();
  await signIn(page, member, "profil");
  await openLeave(page);
  await choose(page, "Radera mitt konto");
  await expect(dialog(page, "Radera ditt konto?")).toContainText("Din e-postadress, ditt namn och ditt lösenord raderas. Hushållet har kvar recept, veckor och listor.");
  await confirm(page, "Radera ditt konto?", "Radera");
  await expect(title(page)).toHaveText("Logga in");
  expect((await auth("token?grant_type=password", member)).status).toBe(400);
  await expect(members(await openOnPhone(browser, owner, "familj"))).toHaveText(["AlexDu, ägare"]);
});

test("BR-19-C den som saknar hushåll kan också radera sitt konto", async ({ page }) => {
  const account = await createAccount();
  await signIn(page, account);
  await press(page, "Radera mitt konto");
  await confirm(page, "Radera ditt konto?", "Radera");
  await expect(title(page)).toHaveText("Logga in");
  expect((await auth("token?grant_type=password", account)).status).toBe(400);
});

/** Sam has a question open while the household changes. */
async function askSam(page: Page, choice: string) {
  const { owner, member } = await createFamily();
  await signIn(page, member, "profil");
  await openLeave(page);
  await choose(page, choice);
  return { owner, member };
}

test("BR-19-C blir man ensam medan frågan visas raderas inget förrän man har läst det", async ({ page }) => {
  const { owner, member } = await askSam(page, "Radera mitt konto");
  runSql(`delete from public.members where user_id = '${owner.id}'`);
  await confirm(page, "Radera ditt konto?", "Radera");
  const question = dialog(page, "Radera kontot och hushållet?");
  await expect(question).toContainText("Hushållet har ändrats. Läs igen innan du bestämmer dig.");
  expect((await auth("token?grant_type=password", member)).status).toBe(200);
  await question.getByRole("button", { name: "Avbryt" }).click();
});

test("BR-19-C blir man ägare medan frågan visas får man veta vad som behövs först", async ({ page }) => {
  const { owner, member } = await askSam(page, "Lämna hushållet");
  runSql(`update public.members set is_owner = false where user_id = '${owner.id}'`);
  runSql(`update public.members set is_owner = true where user_id = '${member.id}'`);
  await confirm(page, "Lämna hushållet?", "Lämna hushållet");
  await expect(dialog(page, "Lämna eller radera")).toContainText("Du är ägare.");
});

test("BR-19 utan nät säger appen att inget hände", async ({ page, context }) => {
  const { owner, member } = await createFamily();
  await signIn(page, owner, "familj");
  await chooseForSam(page, "Ta bort ur hushållet");
  await context.setOffline(true);
  await confirm(page, "Ta bort Sam ur hushållet?", "Ta bort");
  await expect(dialog(page, "Ta bort Sam ur hushållet?")).toContainText("Det gick inte. Kontrollera nätet och försök igen.");
  await confirm(page, "Ta bort Sam ur hushållet?", "Avbryt");
  await expect(members(page)).toHaveCount(2);

  await context.setOffline(false);
  const phone = await openOnPhone(page.context().browser()!, member, "profil");
  await openLeave(phone);
  await choose(phone, "Radera mitt konto");
  await phone.context().setOffline(true);
  await confirm(phone, "Radera ditt konto?", "Radera");
  await expect(dialog(phone, "Radera ditt konto?")).toContainText("Du är utan nät, så inget har hänt. Försök igen när nätet är tillbaka.");
  await confirm(phone, "Radera ditt konto?", "Avbryt");
  await openLeave(phone);
  await expect(dialog(phone, "Lämna eller radera").getByRole("alert")).toHaveText("Vi når inte hushållet. Kontrollera nätet och försök igen.");
});

const expectToLookAs = async (page: Page, picture: string) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Not a mask, which would cover the sheet that is on top of it.
  await page.getByText(/^Version /).evaluateAll((versions) => versions.forEach((version) => (version.textContent = "Version")));
  // The widths of the picture before leave the page a pixel higher at times.
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page).toHaveScreenshot(picture);
  await expectToWorkOnPhones(page);
};

test("BR-13-A arken för en medlem ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page }) => {
  const { owner } = await createFamily();
  await signIn(page, owner, "familj");
  // What loads above would move the rest.
  await expect(page.getByText("Kommer efter två veckor")).toBeVisible();
  await expect(page.getByText("Kommer när ni bockar av")).toBeVisible();
  await openMember(page, "Sam");
  await expectToLookAs(page, "member.png");
  await dialog(page, "Sam").getByRole("button", { name: "Ta bort ur hushållet" }).click();
  await expectToLookAs(page, "remove-member.png");
  await confirm(page, "Ta bort Sam ur hushållet?", "Avbryt");
  await expectToWorkOnPhones(page);
  await goTo(page, "Min profil");
  await openLeave(page);
  await expect(page.getByRole("link", { name: "Välj ny ägare" })).toBeVisible();
  await expectToLookAs(page, "owner-leaves.png");
});

test("BR-13-A arken för att lämna och radera ser ut som senast godkända skärmbild, utan axe-fel, och håller i 360 px", async ({ page, browser }) => {
  await signIn(page, await createAccountWithHousehold(), "profil");
  await expect(page.getByLabel("Namn")).toBeVisible();
  await openLeave(page);
  await expect(page.getByRole("button", { name: "Radera mitt konto" })).toBeVisible();
  await expectToLookAs(page, "leave.png");
  await choose(page, "Radera mitt konto");
  await expectToLookAs(page, "delete-account.png");

  const homeless = await openOnPhone(browser, await createAccount(), "");
  await expect(homeless.getByRole("button", { name: "Radera mitt konto" })).toBeVisible();
  await expectToWorkOnPhones(homeless);
});
