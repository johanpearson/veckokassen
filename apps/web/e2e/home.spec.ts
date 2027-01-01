import { execSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, openTab, signIn, tabs } from "./accounts";
import { pressAndSave } from "./check-item";
import { addStore } from "./add-store";
import { call, chooseRecipe, nextWeek } from "./choose-recipe";
import { goTo, title } from "./open-list";
import { expectPlan } from "./plan-screen";

/** Week 53, as in the design. In the past, or the app would think that the session has expired. */
const wednesday = new Date(2020, 11, 30, 12);
test.beforeEach(({ page }) => page.clock.setFixedTime(wednesday));

const dishes: readonly (readonly [string, string[]])[] = [
  ["Kycklinggryta med kokos", ["600 g kycklingfilé", "3 dl ris"]],
  ["Linsbolognese", ["400 g spaghetti", "3 dl röda linser"]],
  ["Ugnslax med dill och potatis", ["600 g laxfilé", "800 g potatis", "1 st citron"]],
  ["Pasta med ärtor och citron", ["400 g pasta", "300 g gröna ärtor", "1 st citron"]],
  ["Högrevschili", ["800 g högrev", "400 g krossade tomater"]],
];
const createPlanned = async (count = dishes.length) => {
  const account = await createAccountWithHousehold();
  for (const [name, rows] of dishes.slice(0, count)) await chooseRecipe(account, name, rows);
  return account;
};
const openHome = async (page: Page, account: Account, shown = "Ugnslax med dill och potatis") => {
  await signIn(page, account, "");
  await expect(title(page)).toHaveText(shown);
};
const empty = "Vad vill ni äta i veckan?";
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const days = (page: Page) => page.getByRole("main").getByRole("listitem");
const sheet = (page: Page) => page.getByRole("dialog", { name: "Ändra veckan" });
const chosenRecipes = async ({ token }: Account): Promise<unknown[]> => (await callSupabase("/rest/v1/week_recipes?select=recipe_id,added_at,day&order=added_at", {}, token)).json();
const expectAccessible = async (page: Page) => {
  // A sheet that moves is between two pixels.
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const target of await page.locator("a:visible, button:visible").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  for (const target of await page.locator(":is(.home, .home-top, .dock) :is(a, button):visible").all()) expect((await target.boundingBox())?.width).toBeGreaterThanOrEqual(44);
  await page.setViewportSize({ width: 390, height: 844 });
};

// Stickprov is gone, but its addresses may be saved on a phone.
for (const path of ["", "recept/42", "stickprov/00000000-0000-4000-8000-000000000001"]) {
  test(`BR-9-A appen öppnas på Hem på /veckokassen/${path}, även efter omladdning`, async ({ page }) => {
    await openHome(page, await createAccountWithHousehold(), empty);
    await page.goto(path);
    await page.reload();
    await expect(page).toHaveTitle("Veckokassen");
    await expect(page.getByRole("banner").getByText("Veckokassen")).toBeVisible();
    await expect(title(page)).toHaveText(empty);
  });
}

test("BR-14-A flikarna syns på varje huvudskärm, vald flik är märkt och omladdning fungerar", async ({ page }) => {
  await openHome(page, await createPlanned());
  for (const [tab, path] of [["Recept", "vara-recept"], ["Lista", "vecka-2020-W53/inkopslista"], ["Hushåll", "familj"], ["Hem", ""]] as const) {
    await openTab(page, tab);
    await expect(page).toHaveURL(new RegExp(`/veckokassen/${path}$`));
    await page.reload();
    await expect(tabs(page).getByRole("link")).toHaveText(["Hem", "Recept", "Lista", "Hushåll"]);
    await expect(tabs(page).locator("[aria-current=page]")).toHaveText(tab);
    await expect(tabs(page)).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
  }
});

test("BR-14-A flikarna syns även på skärmarna under en flik, och fliken ovanför är märkt", async ({ page }) => {
  const account = await createPlanned(1);
  const [{ recipe_id: id }] = (await chosenRecipes(account)) as [{ recipe_id: string }];
  await openHome(page, account, "Ingen middag planerad");
  const screens = [["planera", "Hem"], ["vecka-2020-W53", "Hem"], [`vecka-2020-W53/${id}`, "Recept"], [`vara-recept/${id}`, "Recept"], [`vara-recept/${id}/andra`, "Recept"], ["vara-recept/nytt", "Recept"], [`vara-recept/${id.replace(/^.{8}/, "00000000")}`, "Recept"], ["standardval", "Hushåll"], ["koper-ofta", "Hushåll"], ["butiker", "Hushåll"], ["profil", "Hushåll"], ["profil/losenord", "Hushåll"]] as const;
  for (const [path, tab] of screens) {
    await page.goto(path);
    await expect(tabs(page).locator("[aria-current=page]")).toHaveText(tab);
    await expect(tabs(page)).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
  }
});

test("BR-14-A Våra butiker, Min profil med Logga ut, och versionen finns under Hushåll", async ({ page }) => {
  await openHome(page, await createAccountWithHousehold(), empty);
  await openTab(page, "Hushåll");
  await expect(page.getByText(`Version ${execSync("git rev-parse --short=7 HEAD", { encoding: "utf8" }).trim()}`)).toBeVisible();
  await goTo(page, "Våra butiker");
  await expect(title(page)).toHaveText("Våra butiker");
  await page.getByRole("banner").getByRole("link", { name: "Hushåll" }).click();
  await expect(title(page)).toHaveText("Vårt hushåll");
  await goTo(page, "Min profil");
  await expect(page.getByRole("button", { name: "Logga ut" })).toBeVisible();
});

test("BR-14-B Hem visar dagens middag, resten av veckan och hur mycket som är kvar att handla", async ({ page, browser }) => {
  const account = await createPlanned();
  await openHome(page, account);
  await expect(page.getByRole("banner")).toContainText("I dag, onsdag");
  await expect(page.getByRole("banner")).toContainText("20 min, Eget recept");
  await expect(days(page)).toHaveText([/^Tor Pasta med ärtor och citron 20 min, Eget recept/, /^Fre Högrevschili 20 min/, /^Lör Ingen middag Lägg till en rätt/, /^Sön Ingen middag/]);
  const left = page.getByRole("link", { name: /kvar$/ });
  await expect(left).toHaveText(/^ca \d[\d\s]*\skr 7 varor kvar$/);

  const phone = await browser.newPage();
  await phone.clock.setFixedTime(wednesday);
  await openHome(phone, await createAccountInHouseholdOf(account));
  await phone.getByRole("link", { name: /kvar$/ }).click();
  const [sum = ""] = /^ca [\d\s]+\skr/.exec(await left.innerText()) ?? [];
  await expect(phone.getByRole("banner")).toContainText(sum.trim());
  await pressAndSave(phone, "citron 2 st");
  await expect(left).toContainText("6 varor kvar");
  await openTab(phone, "Hem");
  await expect(phone.getByRole("link", { name: /kvar$/ })).toContainText("6 varor kvar");
});

test("BR-14-B en dyr vecka med många varor får plats på en rad i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const wares = "ris salt smör mjölk ägg potatis morötter citron bacon majs kaffe ketchup senap honung pasta bulgur keso gurka banan paprika avokado vitlök fetaost".split(" ");
  await chooseRecipe(account, "Aaa fest", ["3 kg oxfilé", ...wares.map((ware) => `200 g ${ware}`)], { day: 5 });
  await openHome(page, account, "Ingen middag planerad");
  await page.setViewportSize({ width: 360, height: 741 });
  const left = page.getByRole("link", { name: /kvar$/ });
  await expect(left).toHaveText(/^ca \d\s\d{3}\skr 24 varor kvar$/);
  expect((await left.boundingBox())?.height).toBe(52);
});

test("BR-14-B receptet öppnas från Hem, och både pilen och mobilens bakåt leder tillbaka dit", async ({ page }) => {
  await openHome(page, await createPlanned());
  await goTo(page, "Ugnslax med dill och potatis");
  await expect(page.getByText("Ligger i vecka 53.")).toBeVisible();
  await goTo(page, "Tillbaka till Hem");
  await expect(title(page)).toHaveText("Ugnslax med dill och potatis");
  await expect(tabs(page)).toBeVisible();
  await days(page).getByRole("button", { name: /Högrevschili/ }).click();
  await page.getByRole("dialog", { name: "Fredag: Högrevschili" }).getByRole("link", { name: "Visa receptet" }).click();
  await expect(title(page)).toHaveText("Högrevschili");
  await page.evaluate(() => void setTimeout(() => history.back()));
  await expect(tabs(page)).toBeVisible();
});

test("BR-14-B en dag utan rätt och veckans sista dag säger det", async ({ page }) => {
  await openHome(page, await createPlanned(2), "Ingen middag planerad");
  await expect(page.getByRole("banner").getByRole("heading").getByRole("link")).toHaveCount(0);
  await page.clock.setFixedTime(new Date(2021, 0, 3, 12));
  await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByRole("banner")).toContainText("I dag, söndag");
  await expect(page.getByText("I dag är veckans sista dag.")).toBeVisible();
  await expect(days(page)).toHaveCount(0);
});

test("BR-14-B när allt är handlat visar Hem ingen summa, och källan till priserna ligger i sidans innehåll", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "ris", size: [1, "kg"], price: 20 }]);
  for (const title of ["Aaa", "Bbb", "Ccc ris"]) await chooseRecipe(account, title, ["2 dl ris"]);
  await openHome(page, account, "Ccc ris");
  await expect(page.getByRole("main").getByRole("link", { name: "Prisdata från primat.nu" })).toBeVisible();
  await expectAccessible(page);
  await goTo(page, "1 vara kvar");
  await page.getByRole("checkbox").click();
  await openTab(page, "Hem");
  await expect(page.getByRole("link", { name: "Allt är handlat" })).toHaveText("Allt är handlat");
});

test("SYN-3-A Hem varnar för recept i den här och nästa vecka med något uteslutet, tills de är borta", async ({ page }) => {
  const account = await createPlanned();
  await chooseRecipe(account, "Aaa satay", ["2 msk jordnötssmör"], { week: nextWeek });
  await call(account, "exclusions", { kind: "allergy", name: "fisk" });
  await call(account, "exclusions", { kind: "allergy", name: "jordnötter" });
  await openHome(page, account);
  const warnings = page.getByRole("alert");
  await expect(warnings).toHaveText([/^Vecka 53: Ugnslax med dill och potatis innehåller fisk\./, /^Vecka 1: Aaa satay innehåller jordnötter\./]);
  await expectAccessible(page);
  await press(page, "Ändra");
  await press(page, "Rensa veckan");
  await expect(title(page)).toHaveText(empty);
  await expect(warnings).toHaveText([/^Vecka 1: Aaa satay/]);
});

test("BR-14-C en tom vecka leder till planeringen och inköpslistan", async ({ page }) => {
  await openHome(page, await createAccountWithHousehold(), empty);
  await goTo(page, "Skriv en inköpslista");
  await expect(title(page)).toHaveText("Inköpslista");
  await openTab(page, "Hem");
  await goTo(page, "Planera veckan");
  await expectPlan(page, "Den här veckan");
  await goTo(page, "Hitta recept");
  await expect(page.getByText("5 av 5 valda")).toBeVisible();
});

test("BR-14-B valen för den här och nästa vecka nås från Hem", async ({ page }) => {
  await openHome(page, await createPlanned());
  await goTo(page, "Planera nästa vecka");
  await expectPlan(page, "Nästa vecka");
  await openTab(page, "Hem");
  await press(page, "Ändra");
  await goTo(page, "Ändra valen");
  await expectPlan(page, "Den här veckan");
});

test("BR-2-E Rensa veckan från Hem går att ångra, och arket stängs med knapp, Escape och tryck utanför", async ({ page }) => {
  const account = await createPlanned();
  const before = await chosenRecipes(account);
  await openHome(page, account);
  for (const close of [() => press(page, "Stäng"), () => page.keyboard.press("Escape"), () => page.mouse.click(195, 100)]) {
    await press(page, "Ändra");
    await expect(sheet(page)).toBeVisible();
    await close();
    await expect(sheet(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Ändra" })).toBeFocused();
  }
  await press(page, "Ändra");
  await expectAccessible(page);
  await press(page, "Rensa veckan");
  await expect(title(page)).toHaveText(empty);
  await expect(page.getByText("Veckan är rensad")).toBeVisible();
  expect(await chosenRecipes(account)).toEqual([]);
  await expectAccessible(page);
  await press(page, "Ångra");
  await expect(title(page)).toHaveText("Ugnslax med dill och potatis");
  await expect(page.getByText("Veckan är rensad")).toHaveCount(0);
  expect(await chosenRecipes(account)).toEqual(before);
});

test("BR-2-E på ett långsamt nät är veckan tom så fort den är rensad, och Ångra återställer den", async ({ page }) => {
  const account = await createPlanned();
  const before = await chosenRecipes(account);
  await openHome(page, account);
  await expect(page.getByText(/varor kvar/)).toBeVisible();
  let isCleared = false;
  let goOn = () => {};
  const waiting = new Promise<void>((resolve) => (goOn = resolve));
  await page.route(/\/(week_recipes|change_week)(\?|$)/, async (route) => {
    if (route.request().url().endsWith("/change_week")) isCleared = true;
    else if (isCleared) await waiting;
    await route.continue();
  });
  await press(page, "Ändra");
  await press(page, "Rensa veckan");
  await expect(title(page)).toHaveText(empty);
  await expect(page.getByText("Veckan är rensad")).toBeVisible();
  goOn();
  await press(page, "Ångra");
  await expect(title(page)).toHaveText("Ugnslax med dill och potatis");
  expect(await chosenRecipes(account)).toEqual(before);
});

test("BR-14-B Hem och Lista går att läsa utan nät, och en rensning som inte gick säger det", async ({ page, context }) => {
  await openHome(page, await createPlanned());
  await expect(page.getByText(/varor kvar/)).toBeVisible();
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await page.close();
  await context.setOffline(true);
  const offline = await context.newPage();
  await offline.clock.setFixedTime(wednesday);
  await offline.goto("");
  await expect(title(offline)).toHaveText("Ugnslax med dill och potatis");
  await expect(offline.getByText("Du är utan nät. Veckan hämtades 30 december kl. 12:00.")).toBeVisible();
  await expect(offline.getByText("Vi når inte det ni har uteslutit. Kontrollera nätet och försök igen.")).toBeVisible();
  await expect(days(offline)).toHaveCount(4);
  await press(offline, "Ändra");
  await press(offline, "Rensa veckan");
  await expect(offline.getByRole("alert").filter({ hasText: "Veckan ändrades inte. Kontrollera nätet och försök igen." })).toBeVisible();
  await expect(days(offline)).toHaveCount(4);
  // The clock must go on, or the week that is fetched now is not newer.
  await offline.clock.setFixedTime(new Date(wednesday.getTime() + 60_000));
  await context.setOffline(false);
  await expect(offline.getByRole("alert")).toHaveCount(0);
  await context.setOffline(true);
  await openTab(offline, "Lista");
  await expect(offline.getByRole("checkbox")).toHaveCount(7);
});

test("BR-2-C menyn för en rätt har Byt recept, som öppnar veckans förslag utan att ändra något", async ({ page }) => {
  await openHome(page, await createPlanned());
  const planned = await days(page).allTextContents();
  await days(page).filter({ hasText: "Högrevschili" }).getByRole("button").first().click();
  await page.getByRole("dialog").getByRole("link", { name: "Byt recept" }).click();
  await expect(title(page)).toHaveText("Vad blir det vecka 53?");
  await expect(page.getByRole("button", { name: "Ta bort Högrevschili" })).toBeVisible();
  await page.goBack();
  await expect(days(page)).toHaveText(planned);
});

test("BR-14-B utan nät och utan sparad vecka säger Hem det", async ({ page }) => {
  await page.route("**/rest/v1/week_recipes*", (route) => route.fulfill({ status: 500 }));
  await signIn(page, await createPlanned(), "");
  await expect(page.getByRole("alert")).toHaveText("Vi når inte veckan. Kontrollera nätet och försök igen.", { timeout: 12_000 });
  await expect(title(page)).toHaveText("Vecka 53");
  await expectAccessible(page);
  await page.unroute("**/rest/v1/week_recipes*");
  await press(page, "Försök igen");
  await expect(title(page)).toHaveText("Ugnslax med dill och potatis");
});

test("BR-13-A Hem ser ut som senast godkända skärmbild, planerad, med arket och tom, utan axe-fel, och håller i 360 px", async ({ page }) => {
  await openHome(page, await createPlanned());
  await expect(page.getByText("7 varor kvar")).toBeVisible();
  await expect(page).toHaveScreenshot("home.png");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page).toHaveScreenshot("rest-of-week.png");
  await expectAccessible(page);
  await press(page, "Ändra");
  await expect(page).toHaveScreenshot("change-week.png");
  await press(page, "Rensa veckan");
  await expect(page.getByText("Veckan är rensad")).toBeVisible();
  await expect(page).toHaveScreenshot("empty-week.png");
});
