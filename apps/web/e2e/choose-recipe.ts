import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { callSupabase, type createAccountWithHousehold } from "./accounts";

type Account = Awaited<ReturnType<typeof createAccountWithHousehold>>;

/** The week of newYearsDay. */
const thisWeek = "2020-W53";

/** "2 st gul lök", or only "salt". */
function ingredient(original: string) {
  const [, amount, unit = null, item = original] = /^([\d.]+) (\S+) (.+)$/u.exec(original) ?? [];
  return { original, status: "clear", item, amount: amount ? Number(amount) : null, unit };
}
async function call(account: Account, path: string, body: object) {
  const response = await callSupabase(`/rest/v1/${path}`, { method: "POST", body: JSON.stringify(body) }, account.token);
  expect(response.ok).toBe(true);
}
/** Saves the recipe and puts it in the week. */
export async function chooseRecipe(account: Account, title: string, rows: string[], week = thisWeek) {
  const id = randomUUID();
  await call(account, "rpc/save_own_recipe", { id, title, minutes: 20, servings: 4, own_steps: null, ingredients: rows.map(ingredient) });
  await call(account, "week_recipes", { week, recipe_id: id });
}
