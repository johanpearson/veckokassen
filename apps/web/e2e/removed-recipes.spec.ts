import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { databaseFor } from "../../../supabase/functions/radera-borttagna-recept/database";
import { removeRecipes } from "../../../supabase/functions/radera-borttagna-recept/remove-recipes";
import { type Account, createAccountWithHousehold, runSql, signIn } from "./accounts";
import { call, chooseRecipe, suggestNothing, thisWeek } from "./choose-recipe";
import { goToRecipes } from "./list-sheets";
import { monday, openList } from "./open-list";

test.beforeEach(({ page }) => page.clock.setFixedTime(monday));

const expectNoAxeErrors = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
const checked = (page: Page) => page.getByText("om ReceptAPI har tagit bort några recept");

/** Made up. Returns the slug, which no other test has, since the job deletes in all households. */
async function saveOnline(account: Account, title: string, item: string) {
  const slug = randomUUID();
  const ingredients = [{ original: `2 st ${item}`, status: "clear", item, amount: 2, unit: "st" }];
  await call(account, "rpc/save_receptapi_recipe", { slug, title, source_url: `https://www.exempel.se/${slug}`, minutes: 30, servings: 2, allergens: [], ingredients });
  return slug;
}

/** The job itself, with the real database. Made up: that a week has gone, and the answer from ReceptAPI. */
async function runJob(slug: string) {
  const { VITE_SUPABASE_URL: supabaseUrl, SUPABASE_SECRET_KEY: apikey = "" } = process.env;
  const database = databaseFor(new Request("https://projekt.example", { headers: { apikey } }), supabaseUrl);
  const answer = await removeRecipes({
    key: "hemlig-nyckel",
    fetch: async () => Response.json({ data: [{ slug }] }),
    pause: async () => {},
    database: { ...database, claim: async () => ({ status: "free", since: "2020-12-25" }) },
  });
  return answer.json();
}

test("BR-11-A ett recept som ReceptAPI har tagit bort försvinner från listan, och veckan säger vad det hette", async ({ page }) => {
  const account = await createAccountWithHousehold();
  await suggestNothing(account);
  const slug = await saveOnline(account, "Nätets paj", "purjolök");
  await saveOnline(account, "Nätets soppa", "palsternacka");
  runSql(`insert into public.week_recipes (household_id, week, recipe_id) select household_id, '${thisWeek}', id from public.recipes where receptapi_slug = '${slug}'`);
  await chooseRecipe(account, "Aaa eget", ["1 st rödlök"]);
  await openList(page, account);
  const row = (name: RegExp) => page.getByRole("listitem").filter({ hasText: name });
  await expect(row(/purjolök/i)).toBeVisible();

  expect(await runJob(slug)).toEqual({ removed: 1 });
  await page.reload();
  await expect(row(/purjolök/i)).toHaveCount(0);
  await row(/rödlök/i).getByRole("checkbox").click();
  await expect(page.getByText("1 av 1 i korgen")).toBeVisible();

  await goToRecipes(page);
  await expect(page.getByText("Nätets paj finns inte längre. Receptet kom från ReceptAPI och är borttaget.")).toBeVisible();
  await expect(page.getByRole("contentinfo").getByRole("status")).toHaveText("1 av 7 valda");
  await expectNoAxeErrors(page);
  await expect(page).toHaveScreenshot("removed-recipe.png");
  await page.getByText("Nästa vecka").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vad blir det vecka 1?");
  await expect(page.getByText("finns inte längre")).toHaveCount(0);

  await page.goto("familj");
  await expect(checked(page)).toHaveText(/^Vi kontrollerade senast \d+ \p{L}+ om/u);
});

for (const { name, checkedAt, text } of [
  { name: "visar när kontrollen av borttagna recept senast lyckades", checkedAt: "2020-12-28T04:23:00Z", text: "Vi kontrollerade senast 28 december om ReceptAPI har tagit bort några recept." },
  {
    name: "säger till när kontrollen har slutat fungera",
    checkedAt: "2020-12-20T04:23:00Z",
    text: "Vi kontrollerade senast 20 december om ReceptAPI har tagit bort några recept. Det ska ske varje vecka. Den som sköter appen kan rätta det, se docs/SETUP.md.",
  },
  { name: "säger att kontrollen inte har gjorts än", checkedAt: null, text: "Vi har inte kontrollerat än om ReceptAPI har tagit bort några recept." },
]) {
  test(`BR-11-A Hushåll ${name}`, async ({ page }) => {
    await page.route("**/rpc/receptapi_removals_check", (route) => route.fulfill({ json: [{ checked_at: checkedAt }], headers: { "access-control-allow-origin": "*" } }));
    await signIn(page, await createAccountWithHousehold(), "familj");
    await expect(checked(page)).toHaveText(text);
    await expectNoAxeErrors(page);
  });
}

test("BR-11-A den som inte har något från ReceptAPI ser inget om kontrollen", async ({ page }) => {
  const answered = page.waitForResponse("**/rpc/receptapi_removals_check");
  await signIn(page, await createAccountWithHousehold(), "familj");
  expect(await (await answered).json()).toEqual([]);
  await expect(checked(page)).toHaveCount(0);
});
