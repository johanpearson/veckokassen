import { expect, type Page, test } from "@playwright/test";
import { type Account, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn } from "./accounts";
import { addStore } from "./add-store";
import { call } from "./choose-recipe";
import { goTo, monday, title } from "./open-list";
import { openProfile } from "./open-profile";
import { expectToWorkOnPhones } from "./works-on-phones";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const watch = (account: Account, ...wares: string[]) => call(account, "watched_wares", wares.map((ware) => ({ ware })));
const row = (page: Page, name: string) => page.getByRole("list", { name: "Varor ni bevakar" }).getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });
const put = (page: Page, name: string) => page.getByRole("button", { name: `Lägg på listan: ${name}` });
const openWatched = (page: Page, account: Account) => signIn(page, account, "koper-ofta");

test("BR-18 ett tryck i Köper ofta lägger varan på listan en gång, och hela hushållet ser att den ligger där", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await watch(account, "kaffe", "smör");
  await openWatched(page, account);
  await expect(row(page, "smör")).not.toContainText("Ligger på listan");
  await put(page, "smör").click();
  await expect(page.locator(".toast")).toContainText("Smör ligger på listan");
  await expect(row(page, "smör")).toContainText("Ligger på listan");
  await expect(row(page, "kaffe")).not.toContainText("Ligger på listan");
  // Still there, so that it keeps the focus, but it does nothing more.
  await expect(put(page, "smör")).toBeFocused();
  await expect(put(page, "smör")).toBeDisabled();
  await put(page, "smör").press("Enter");

  const other = await browser.newPage();
  await other.clock.setFixedTime(monday);
  await openWatched(other, await createAccountInHouseholdOf(account));
  await expect(row(other, "smör")).toContainText("Ligger på listan");
  await openTab(other, "Lista");
  const butter = other.getByRole("checkbox", { name: /^smör/ });
  await expect(butter).toHaveCount(1);
  await butter.click();
  // In the basket, so the next one has to be put on the list.
  await expect(row(page, "smör")).not.toContainText("Ligger på listan");
  await expect(put(page, "smör")).toBeEnabled();
});

test("BR-18 en vara från Köper ofta ligger på listan som Lista öppnar, även när en egen lista visades sist", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await watch(account, "smör");
  await call(account, "lists", { id: crypto.randomUUID(), name: "Apoteket" });
  await signIn(page, account, "");
  await openTab(page, "Lista");
  await page.getByRole("button", { name: /^Apoteket/ }).click();
  await expect(title(page)).toHaveText("Apoteket");
  await openTab(page, "Hushåll");
  await goTo(page, "Köper ofta");
  await put(page, "smör").click();
  await expect(row(page, "smör")).toContainText("Ligger på listan");
  await openTab(page, "Lista");
  await expect(page.getByRole("checkbox", { name: /^smör/ })).toBeVisible();
});

test("BR-18 plus väntar tills listan har hämtats, så att varan inte hamnar där två gånger", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await watch(account, "smör");
  let answer = () => {};
  const isAnswered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/own_items*", async (route) => {
    await isAnswered;
    await route.continue();
  });
  await openWatched(page, account);
  await expect(put(page, "smör")).toBeDisabled();
  answer();
  await expect(put(page, "smör")).toBeEnabled();
});

test("BR-18 säger servern nej till varan säger Köper ofta det, även när en hämtning skickade den", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await watch(account, "smör");
  await openWatched(page, account);
  await expect(put(page, "smör")).toBeEnabled();
  let answer = () => {};
  const isAnswered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/own_items*", async (route) => {
    if (route.request().method() === "POST") return route.fulfill({ status: 400 });
    await isAnswered;
    await route.continue();
  });
  const showAgain = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  const isFetching = page.waitForRequest("**/rest/v1/own_items*");
  await showAgain();
  await isFetching;
  // Waits for the first one, and is before the press.
  await showAgain();
  await put(page, "smör").click();
  await expect(page.locator(".toast")).toContainText("Smör ligger på listan");
  answer();
  await expect(page.locator(".toast")).toContainText("Ändringen gick inte att spara. Försök igen.");
  await expect(row(page, "smör")).not.toContainText("Ligger på listan");
});

test("BR-18-A nedsatta varor står överst i Köper ofta med pris och butik", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await addStore(account, { chain: "ica", name: "ICA Exempel" }, [{ ware: "Tvättmedel Color", size: [450, "g"], price: 69, more: { brand: "Exempeltvätt", offerPrice: 45, normalPrice: 69, wares: [], shelfWares: ["tvättmedel"] } }]);
  await watch(account, "blöjor", "kaffe", "tvättmedel");
  await openWatched(page, account);
  const rows = page.getByRole("list", { name: "Varor ni bevakar" }).getByRole("listitem");
  await expect(rows).toHaveText([/^tvättmedel.*Extrapris på ICA Exempel, 45 kr/, /^blöjor/, /^kaffe/]);
  await expectToWorkOnPhones(page);
});

test("BR-19 Min profil har namn, startflik, notiser, konto och utloggning i var sin grupp", async ({ page }) => {
  await openProfile(page, await createAccountWithHousehold());
  const group = (name: string) => page.getByRole("region", { name });
  await expect(group("Du").getByLabel("Namn")).toBeVisible();
  await expect(group("Du").getByRole("radio", { name: "Lista" })).toBeVisible();
  await expect(group("Notiser").getByRole("switch")).toHaveCount(2);
  await expect(group("Konto").getByRole("link", { name: "Byt lösenord" })).toBeVisible();
  await expect(group("Konto").getByRole("button", { name: "Om dina uppgifter" })).toBeVisible();
  await expect(group("Lämna appen").getByRole("button")).toHaveText(["Logga ut", "Lämna hushållet eller radera kontot"]);
  await expectToWorkOnPhones(page);
});

test("BR-6 vägen tillbaka ligger överst i Våra butiker och Koppla varorna, som på andra undersidor", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await addStore(account, { chain: "ica", name: "ICA Exempel" }, []);
  await signIn(page, account, "butiker");
  for (const [screen, above] of [["Våra butiker", "Hushåll"], ["Koppla varorna", "Våra butiker"]] as const) {
    await expect(title(page)).toHaveText(screen);
    const back = await page.getByRole("banner").getByRole("link", { name: above }).boundingBox();
    const heading = await title(page).boundingBox();
    expect(back?.x).toBeLessThan(40);
    expect(back?.y).toBeLessThan(heading?.y ?? 0);
    await expectToWorkOnPhones(page);
    if (screen === "Våra butiker") await goTo(page, "Koppla varorna");
  }
});
