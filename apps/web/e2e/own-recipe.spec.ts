import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { callSupabase, createAccountInHouseholdOf, createAccountWithHousehold, signIn } from "./accounts";
import { writeOwn } from "./add-recipe";
import { monday } from "./open-list";
import { showWholePage } from "./whole-page";

const clear = (original: string, item: string, amount: number, unit: string) => ({ original, status: "clear", item, amount, unit });
const meatballs = {
  title: "Mormors köttbullar", minutes: 45, servings: 2, own_steps: "Rulla bullarna.\nStek i smör.",
  ingredients: [clear("500 g blandfärs", "blandfärs", 500, "g"), clear("800 g potatismos", "potatismos", 800, "g"), clear("1 dl lingon", "lingon", 1, "dl")],
};
const fromSite = { minutes: 30, servings: 4 };
const salmon = { ...fromSite, title: "Ugnslax med dill och potatis", source_url: "https://www.exempel.se/lax", ingredients: [clear("600 g laxfilé", "laxfilé", 600, "g"), clear("800 g potatis", "potatis", 800, "g"), clear("1 knippe dill", "dill", 1, "knippe")] };

type Account = Awaited<ReturnType<typeof createAccountWithHousehold>>;
const saveRecipe = async ({ token }: Account, recipe: object) => {
  const own = !("source_url" in recipe);
  const id = randomUUID();
  const response = await callSupabase(`/rest/v1/rpc/${own ? "save_own_recipe" : "save_recipe"}`, { method: "POST", body: JSON.stringify(own ? { ...recipe, id } : recipe) }, token);
  expect(response.ok).toBe(true);
  return id;
};
const openPage = async (page: Page, account: Account, path = "vara-recept") => {
  await signIn(page, account);
  await page.goto(path);
};
const cards = (page: Page) => page.getByRole("main").getByRole("listitem");
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const newIngredient = (page: Page) => page.getByLabel("Lägg till en ingrediens");
const writeRow = async (page: Page, row: string) => {
  await newIngredient(page).fill(row);
  await newIngredient(page).press("Enter");
};
const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("BR-12-B ett eget recept skrivs, syns för den andra i hushållet, BR-8-C men inte för andra", async ({ page, browser }) => {
  const account = await createAccountWithHousehold();
  await openPage(page, account);
  await writeOwn(page);
  await expect(page.getByRole("status")).toHaveText("Kvar innan du kan spara: titel, tid, portioner, minst en ingrediens.");
  await page.getByLabel("Titel").fill("Mormors köttbullar");
  await page.getByLabel("Tid i minuter").fill("45");
  await page.getByLabel("Portioner").fill("2");
  await writeRow(page, "500 g blandfärs");
  await writeRow(page, "Salt efter smak");
  await writeRow(page, "smör");
  const butter = page.getByRole("group", { name: "smör" });
  await expect(butter.getByText("Ange mängd, till exempel 25 g")).toBeVisible();
  await press(page, "Spara i Våra recept");
  await expect(butter.getByLabel("Mängd")).toBeFocused();
  await butter.getByLabel("Mängd").fill("25");
  await butter.getByLabel("Enhet").selectOption("g");
  await page.getByLabel("Gör så här").fill("Rulla bullarna.\nStek i smör.");
  // Without pressing "Lägg till".
  await newIngredient(page).fill("1 dl lingon");
  await press(page, "Spara i Våra recept");

  const family = await browser.newPage();
  await expect(page.getByText("45 min, 2 portioner, eget recept")).toBeVisible();
  await openPage(family, await createAccountInHouseholdOf(account));
  await expect(cards(family)).toHaveText([/^Mormors köttbullar650–750\skcal\/portion, Eget recept$/]);
  await cards(family).getByRole("link").click();
  await expect(family.getByRole("listitem")).toHaveText(["500 gblandfärs", "saltFör 2 portioner: Salt efter smak", "25 gsmör", "1 dllingon"]);
  await expect(family.getByText("Rulla bullarna. Stek i smör.")).toBeVisible();
  await expect(family.getByRole("banner").getByRole("button")).toHaveCount(0);

  const stranger = await browser.newPage();
  await openPage(stranger, await createAccountWithHousehold(), new URL(page.url()).pathname);
  await expect(stranger.getByRole("heading")).toHaveText("Receptet finns inte. Det kan ha tagits bort.");
});

test("BR-12-B ett eget recept ändras", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openPage(page, account, `vara-recept/${await saveRecipe(account, meatballs)}`);
  await page.getByLabel("Egna anteckningar").fill("dubbel sats");
  await press(page, "Spara anteckningar");
  await expect(page.getByText("Anteckningarna är sparade.")).toBeVisible();
  await page.getByRole("link", { name: "Ändra receptet" }).click();
  await page.getByRole("link", { name: "Avbryt" }).click();
  await expect(page.getByLabel("Egna anteckningar")).toHaveValue("dubbel sats");
  await page.getByRole("link", { name: "Ändra receptet" }).click();
  await expect(page.getByLabel("Gör så här")).toHaveValue(meatballs.own_steps);
  await page.getByLabel("Titel").fill("Farmors köttbullar");
  await press(page, "Ändra: 1 dl lingon");
  await press(page, "Ta bort: 1 dl lingon");
  await expect(newIngredient(page)).toBeFocused();
  await writeRow(page, "2 dl gräddsås");
  await press(page, "Spara i Våra recept");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Farmors köttbullar");
  await expect(page.getByRole("listitem")).toHaveText(["500 gblandfärs", "800 gpotatismos", "2 dlgräddsås"]);
  await page.getByRole("link", { name: "Tillbaka till Våra recept" }).click();
  await expect(cards(page)).toHaveText(["Farmors köttbullarminst 600\u00a0kcal/portion, Eget recept"]);
});

test("BR-12-B ett eget recept tas bort först när man har bekräftat, och inte utan nät", async ({ page, context }) => {
  const account = await createAccountWithHousehold();
  await openPage(page, account, `vara-recept/${await saveRecipe(account, meatballs)}`);
  await press(page, "Ta bort receptet");
  await expect(page.getByRole("dialog", { name: "Ta bort receptet?" })).toBeVisible();
  await expectNoAxeErrors(page);
  await press(page, "Behåll receptet");
  await expect(page.getByRole("dialog")).toBeHidden();
  await press(page, "Ta bort receptet");
  await context.setOffline(true);
  await press(page, "Ta bort");
  await expect(page.getByText("Receptet togs inte bort.")).toBeVisible();
  await context.setOffline(false);
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/rest/v1/recipes*", async (route) => {
    await answered;
    await route.continue();
  });
  await press(page, "Ta bort");
  await press(page, "Behåll receptet");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Tar bort receptet.")).toBeVisible();
  answer();
  await expect(page.getByText("Här är det tomt än.")).toBeVisible();
});

test("BR-12-B utan nät finns det skrivna receptet kvar, och ett nytt försök ger inte två", async ({ page }) => {
  await openPage(page, await createAccountWithHousehold(), "vara-recept/nytt");
  for (const [label, text] of [["Titel", "Gryta"], ["Tid i minuter", "20"], ["Portioner", "2"], ["Lägg till en ingrediens", "2 dl ris"]] as const) {
    await page.getByLabel(label).fill(text);
  }
  // The recipe is saved, but the answer is lost.
  await page.route("**/rpc/save_own_recipe", async (route) => {
    await route.fetch();
    await route.abort();
  }, { times: 1 });
  await press(page, "Spara i Våra recept");
  await expect(page.getByRole("status")).toHaveText("Receptet sparades inte. Kontrollera nätet och försök igen.");
  await press(page, "Spara i Våra recept");
  await page.getByRole("link", { name: "Tillbaka till Våra recept" }).click();
  await expect(cards(page)).toHaveText(["Gryta299 kcal/portion, Eget recept"]);
});

test("BR-12-B flikarna och sökningen visar rätt recept, och förklarar när det är tomt", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await openPage(page, account);
  await expect(page.getByText("Här är det tomt än.")).toBeVisible();
  await press(page, "Egna");
  await expect(page.getByText("Inga egna recept än.")).toBeVisible();
  await press(page, "Från nätet");
  await expect(page.getByText("Inga recept från nätet än.")).toBeVisible();

  await saveRecipe(account, meatballs);
  await saveRecipe(account, salmon);
  await page.reload();
  await press(page, "Alla");
  await expect(cards(page)).toHaveCount(2);
  await press(page, "Från nätet");
  await expect(cards(page)).toHaveText(["Ugnslax med dill och potatis444 kcal/portion, exempel.se"]);
  await page.getByRole("searchbox", { name: "Sök rätt eller ingrediens" }).fill("blandfärs");
  await expect(page.getByText("Inget recept här matchar sökningen.")).toBeVisible();
  await press(page, "Egna");
  await expect(cards(page)).toHaveText(["Mormors köttbullarminst 550\u00a0kcal/portion, Eget recept"]);
});

test("BR-13-A Våra recept och egna recept ser ut som senast godkända skärmbild, håller i 360 px, utan axe-fel", async ({ page }) => {
  await page.clock.setFixedTime(monday);
  const account = await createAccountWithHousehold();
  const id = await saveRecipe(account, meatballs);
  const others = [
    salmon,
    { ...fromSite, title: "Högrevschili", source_url: "https://www.exempel.se/chili", ingredients: [clear("800 g högrev", "högrev", 800, "g"), clear("2 burkar kidneybönor", "kidneybönor", 2, "burk")] },
    { ...meatballs, title: "Halloumi med kikärter", ingredients: [clear("400 g halloumi", "halloumi", 400, "g"), clear("1 burk kikärter", "kikärter", 1, "burk")] },
    { ...fromSite, title: "Kycklingfajitas i ugn", source_url: "https://www.exempel.se/fajitas", ingredients: [clear("600 g kycklingfilé", "kycklingfilé", 600, "g"), clear("3 paprikor", "paprika", 3, "st")] },
    { ...fromSite, title: "Pasta med ärtor och citron", source_url: "https://www.exempel.se/pasta", ingredients: [clear("400 g pasta", "pasta", 400, "g"), clear("300 g ärtor", "ärtor", 300, "g"), clear("1 citron", "citron", 1, "st")] },
  ];
  for (const recipe of others) await saveRecipe(account, recipe);
  const expectToFit = async () => {
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    for (const target of await page.locator("button:visible, input, select, textarea, a").all()) expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await page.setViewportSize({ width: 390, height: 844 });
  };
  const expectScreen = async (name: `${string}.png`) => {
    if (name !== "saved-recipes.png") await showWholePage(page);
    await expect(page).toHaveScreenshot(name);
    await expectNoAxeErrors(page);
    await expectToFit();
  };
  await openPage(page, account);
  await expect(cards(page)).toHaveCount(6);
  await expectScreen("saved-recipes.png");
  await page.goto(`vara-recept/${id}`);
  await expect(page.getByRole("heading", { name: "Gör så här" })).toBeVisible();
  await expectScreen("own-recipe.png");
  await page.getByRole("link", { name: "Ändra receptet" }).click();
  await writeRow(page, "smör");
  await expectScreen("own-recipe-form.png");
});

test("BR-4-A Våra recept visar kcal per portion och källan, BR-4-B men inget när det inte går att räkna, och håller i 360 px", async ({ page }) => {
  const account = await createAccountWithHousehold();
  const site = `${"recept".repeat(10)}.exempel.se`;
  await saveRecipe(account, { ...fromSite, title: "Superlångtreceptnamnutanmellanslagsominteryms", source_url: `https://${site}/ris`, ingredients: [clear("400 g ris", "ris", 400, "g")] });
  const unknown = await saveRecipe(account, { ...meatballs, ingredients: [clear("1 st drakfrukt", "drakfrukt", 1, "st")] });
  await openPage(page, account);
  await expect(cards(page)).toHaveText(["Mormors köttbullarEget recept", `Superlångtreceptnamnutanmellanslagsominteryms352 kcal/portion, ${site}`]);
  const source = page.getByRole("link", { name: "Näringsvärden från Livsmedelsverket" });
  await expect(source).toBeVisible();
  await expect(page.getByText("Appen har räknat ut värdena från ingredienserna.")).toBeVisible();
  await expectNoAxeErrors(page);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  const text = page.getByText("352 kcal/portion");
  expect(await text.evaluate(({ parentElement }) => parentElement!.scrollWidth - parentElement!.clientWidth)).toBe(0);
  await page.getByRole("searchbox").fill("Mormors");
  await expect(source).toHaveCount(0);
  await cards(page).getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`${unknown}$`));
});
