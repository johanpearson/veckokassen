import { expect, type Page, test } from "@playwright/test";
import { type Account, callSupabase, createAccountWithHousehold } from "./accounts";
import { addStore } from "./add-store";
import { openBasket } from "./basket";
import { chooseRecipe } from "./choose-recipe";
import { haveIt, openMenu } from "./list-sheets";
import { monday, openList } from "./open-list";

/** What the household has bought, the last day first. Nothing in the app shows it yet. */
const bought = async ({ token }: Account): Promise<unknown> =>
  (await callSupabase("/rest/v1/purchases?select=item,bought_on,chain,store_id,kronor,is_estimated&order=bought_on.desc,item", {}, token)).json();
const box = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}`, "iu") });
async function write(page: Page, ...texts: string[]) {
  const field = page.getByRole("textbox", { name: "Lägg till en vara" });
  for (const text of texts) {
    await field.fill(text);
    await field.press("Enter");
  }
}
const undo = (page: Page) => page.getByRole("button", { name: "Ångra" });
const day = "2020-12-28";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

test("BR-20-A det som bockas av sparas med dag, butik och priset som visades, och försvinner när det inte längre är köpt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis", "3 st gula lökar", "salt"]);
  const store = { chain: "lidl", store_id: await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "potatis", size: [1, "kg"], price: 11 }]) };
  await openList(page, account, "Lidl Exempel");
  const potatoes = { item: "potatis", bought_on: day, ...store, kronor: 22, is_estimated: false };
  const onion = { item: "gul lök", bought_on: day, ...store, kronor: 15, is_estimated: true };
  const salt = { item: "salt", bought_on: day, ...store, kronor: null, is_estimated: false };

  for (const name of ["potatis", "gul lök", "salt"]) await box(page, name).click();
  await expect.poll(() => bought(account)).toEqual([onion, potatoes, salt]);
  await openBasket(page);
  await box(page, "salt").click();
  await expect.poll(() => bought(account)).toEqual([onion, potatoes]);
  await (await haveIt(page, "gul lök")).click();
  await expect.poll(() => bought(account)).toEqual([potatoes]);
  await (await openMenu(page, "potatis")).getByRole("button", { name: /^Ta bort från listan/ }).click();
  await expect.poll(() => bought(account)).toEqual([]);
  await undo(page).click();
  await expect.poll(() => bought(account)).toEqual([potatoes]);
});

test("BR-20-A en rad som är både receptets och hushållets egen är ett köp, och utan butik sparas vårt uppskattade pris", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["1 l mjölk"]);
  await openList(page, account);
  await write(page, "2 l mjölk", "tandkräm");
  // Our own estimate is 15 kr for 1 l.
  await expect(page.getByRole("listitem").filter({ hasText: "mjölk" }).locator("label")).toContainText("3 × 1 l ca 45 kr", { ignoreCase: true });
  const noStore = { bought_on: day, chain: null, store_id: null };
  const milk = { item: "mjölk", ...noStore, kronor: 45, is_estimated: true };
  await box(page, "tandkräm").click();
  await openBasket(page);
  await box(page, "mjölk").click();
  await expect.poll(() => bought(account)).toEqual([milk, { item: "tandkräm", ...noStore, kronor: null, is_estimated: false }]);
  await box(page, "tandkräm").click();
  await expect.poll(() => bought(account)).toEqual([milk]);
  await box(page, "mjölk").click();
  await expect.poll(() => bought(account)).toEqual([]);
});

test("BR-20-A det som bockas av utan nät sparas med dagen det hände", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["salt"]);
  await openList(page, account);
  await expect(box(page, "salt")).toBeVisible();
  await context.setOffline(true);
  await box(page, "salt").click();
  await page.clock.setFixedTime(new Date(2020, 11, 30, 8));
  expect(await bought(account)).toEqual([]);
  await context.setOffline(false);
  await expect.poll(() => bought(account)).toMatchObject([{ item: "salt", bought_on: day }]);
});

test("BR-20-A en vara som bockas av igen medan den första avbockningen skickas sparas som den senaste", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["salt"]);
  await openList(page, account);
  let send = () => {};
  const isTimeToSend = new Promise<void>((resolve) => (send = resolve));
  await page.route("**/rest/v1/checked_items*", async (route) => {
    if (route.request().method() === "POST") await isTimeToSend;
    await route.continue();
  });
  const isSending = page.waitForRequest((request) => request.url().includes("checked_items") && request.method() === "POST");
  await box(page, "salt").click();
  await isSending;
  await page.clock.setFixedTime(new Date(2020, 11, 28, 23, 59, 59));
  await box(page, "salt").click();
  await page.clock.setFixedTime(new Date(2020, 11, 29, 0, 0, 1));
  await box(page, "salt").click();
  send();
  await expect.poll(() => bought(account)).toMatchObject([{ item: "salt", bought_on: "2020-12-29" }]);
});

test("BR-20-A en vara på en annan lista än Mat sparas utan butik och pris, eftersom listan inte visar några", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await chooseRecipe(account, "Aaa ett", ["2 kg potatis"]);
  await addStore(account, { chain: "lidl", name: "Lidl Exempel" }, [{ ware: "potatis", size: [1, "kg"], price: 11 }]);
  await openList(page, account, "Lidl Exempel");
  await page.getByRole("button", { name: "Ny lista" }).click();
  await page.getByRole("textbox", { name: "Vad ska listan heta?" }).fill("Marknaden");
  await page.getByRole("button", { name: "Skapa lista" }).click();
  await write(page, "1 kg potatis");
  await box(page, "potatis").click();
  await expect.poll(() => bought(account)).toEqual([{ item: "potatis", bought_on: day, chain: null, store_id: null, kronor: null, is_estimated: false }]);
});
