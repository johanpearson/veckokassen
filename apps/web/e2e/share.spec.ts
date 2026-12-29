import { expect, type Page, test } from "@playwright/test";
import { createAccount, createAccountWithHousehold, createHousehold, fillAndSignIn, signIn } from "./accounts";
import { addSheet, linkField, linkStatus, openAdd } from "./add-recipe";

const link = "https://www.exempel.se/recept/linsgryta?portioner=4&sort=ny";
const recipe = { title: "Linsgryta", minutes: 20, servings: 4, url: link, ingredients: [{ original: "2 dl linser", confident: true, item: "linser", amount: 2, unit: "dl", notes: [] }] };

/** Opens the address that Android opens, built from the app's own manifest. */
async function share(page: Page, shared: { title?: string; text?: string; url?: string }) {
  const { url = "", data = "" } = await (await page.context().newCDPSession(page)).send("Page.getAppManifest");
  const { action, method, params } = JSON.parse(data).share_target;
  expect(method).toBe("GET");
  const address = new URL(action, url);
  for (const [name, value] of Object.entries(shared)) address.searchParams.set(params[name], value);
  await page.goto(address.href);
}
/** The tests never read real pages, so the browser gets the function's answer from here. */
async function answerImports(page: Page) {
  const asked: string[] = [];
  await page.route("**/functions/v1/importera-recept", (route) => {
    if (route.request().method() === "POST") asked.push(route.request().postDataJSON().url);
    return route.fulfill({ json: recipe, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
  });
  return asked;
}
async function shareWithoutAnswer(page: Page) {
  await signIn(page, await createAccountWithHousehold());
  await page.route("**/functions/v1/importera-recept", () => {});
  await share(page, { url: link });
  await expect(linkStatus(page)).toHaveText("Hämtar receptet.");
}
const expectTitle = (page: Page, title: string) => expect(page.getByRole("heading", { level: 1 })).toHaveText(title);

for (const { where, shared } of [
  { where: "i länkfältet", shared: { title: "Linsgryta", url: link } },
  { where: "i textfältet", shared: { title: "Linsgryta", text: `Titta på den här: ${link}` } },
]) {
  test(`BR-11-B en delad länk ${where} leder till granskningen, och bakåt hämtar den inte igen`, async ({ page }) => {
    await signIn(page, await createAccountWithHousehold());
    await page.evaluate(async () => void (await navigator.serviceWorker.ready));
    const asked = await answerImports(page);
    await share(page, shared);
    await expectTitle(page, "Stämmer det här?");
    expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    await page.goBack();
    await expectTitle(page, "Våra recept");
    await expect(page).toHaveURL(/\/veckokassen\/vara-recept$/);
    await page.reload();
    await expectTitle(page, "Våra recept");
    await expect(addSheet(page)).toHaveCount(0);
    await openAdd(page);
    await expect(linkField(page)).toHaveValue("");
    expect(asked).toEqual([link]);
  });
}

test("BR-11-B den utloggade loggar in och hamnar på granskningen, även efter en omladdning", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const asked = await answerImports(page);
  await page.goto("");
  await share(page, { url: link });
  await expectTitle(page, "Logga in");
  await page.reload();
  await fillAndSignIn(page, account);
  await expectTitle(page, "Stämmer det här?");
  expect(asked).toEqual([link]);
});

test("BR-11-B länken är kvar när inloggningen har gått ut, även om svaret dröjer", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await signIn(page, account);
  await page.evaluate(() => {
    const key = "veckokassen-auth";
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? "{}"), expires_at: 1, refresh_token: "gone" }));
  });
  let answerFirst = () => {};
  const isTimeToAnswer = new Promise<void>((resolve) => (answerFirst = resolve));
  await page.route("**/functions/v1/importera-recept", async (route) => {
    await isTimeToAnswer;
    await route.fulfill({ status: 401, headers: { "access-control-allow-origin": "*" } });
  });
  await share(page, { url: link });
  await expectTitle(page, "Logga in");
  await answerImports(page);
  await fillAndSignIn(page, account);
  await expectTitle(page, "Stämmer det här?");
  answerFirst();
});

test("BR-11-B länken är kvar efter en omladdning mitt i hämtningen", async ({ page }) => {
  await shareWithoutAnswer(page);
  await answerImports(page);
  await page.reload();
  await expectTitle(page, "Stämmer det här?");
});

test("BR-11-B länken är kvar när kontot har kommit med i ett hushåll", async ({ page }) => {
  const account = await createAccount();
  await page.goto("");
  await share(page, { url: link });
  await fillAndSignIn(page, account);
  await expect(page.getByText(account.id)).toBeVisible();
  createHousehold(account);
  await answerImports(page);
  await page.reload();
  await expectTitle(page, "Stämmer det här?");
});

test("BR-11-B utan länk förklarar appen vad som saknas", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  const asked = await answerImports(page);
  await share(page, { title: "Linsgryta", text: "Mormors bästa" });
  await expectTitle(page, "Våra recept");
  await expect(linkStatus(page)).toHaveText("Det du delade innehåller ingen länk. Öppna receptet i webbläsaren och dela sidan därifrån.");
  expect(asked).toEqual([]);
});

test("BR-11-B utan nät står den delade länken kvar i fältet", async ({ page, context }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await page.reload();
  await context.setOffline(true);
  await page.goto(`dela?url=${encodeURIComponent(link)}`);
  await expect(linkStatus(page)).toHaveText("Vi når inte servern. Kontrollera nätet och försök igen.");
  await expect(linkField(page)).toHaveValue(link);
});

test("BR-11-B stängs arket utan nät är den delade länken kvar, och hämtas när sidan laddas om med nät", async ({ page }) => {
  await signIn(page, await createAccountWithHousehold());
  await page.route("**/functions/v1/importera-recept", (route) => route.abort());
  await share(page, { url: link });
  await expect(linkStatus(page)).toHaveText("Vi når inte servern. Kontrollera nätet och försök igen.");
  await addSheet(page).getByRole("button", { name: "Stäng" }).click();
  await expect(addSheet(page)).toHaveCount(0);
  await answerImports(page);
  await page.reload();
  await expectTitle(page, "Stämmer det här?");
});

test("BR-11-B stängs arket medan den delade länken hämtas kommer den inte tillbaka", async ({ page }) => {
  await shareWithoutAnswer(page);
  await addSheet(page).getByRole("button", { name: "Stäng" }).click();
  await expect(addSheet(page)).toHaveCount(0);
  const asked = await answerImports(page);
  await page.reload();
  await expectTitle(page, "Våra recept");
  await expect(page.getByText("Här är det tomt än.")).toBeVisible();
  await expect(addSheet(page)).toHaveCount(0);
  expect(asked).toEqual([]);
});
