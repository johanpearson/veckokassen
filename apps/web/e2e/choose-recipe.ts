import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { type Account, callSupabase } from "./accounts";

/** The week of monday. */
export const thisWeek = "2020-W53";
export const nextWeek = "2021-W01";

/** "2 st gul lök", or only "salt". */
function ingredient(original: string) {
  const [, amount, unit = null, item = original] = /^([\d.]+) (\S+) (.+)$/u.exec(original) ?? [];
  return { original, status: "clear", item, amount: amount ? Number(amount) : null, unit };
}
export async function call(account: Account, path: string, body: object) {
  const response = await callSupabase(`/rest/v1/${path}`, { method: "POST", body: JSON.stringify(body) }, account.token);
  expect(response.ok).toBe(true);
}
/** Saves the recipe and puts it in the week. A new household is two adults, so with two servings the amounts are the written ones. */
export async function chooseRecipe(account: Account, title: string, rows: string[], { week = thisWeek, servings = 2, day }: { week?: string; servings?: number; day?: number } = {}) {
  const id = randomUUID();
  await call(account, "rpc/save_own_recipe", { id, title, minutes: 20, servings, own_steps: null, ingredients: rows.map(ingredient) });
  await call(account, "week_recipes", { week, recipe_id: id, day });
}
/** Only this week. */
export const planWeek = (account: Account, change: object) => call(account, "rpc/change_week_plan", { week: thisWeek, change });
/** As under Standardval, before the weeks have recipes. */
export const planEveryWeek = (account: Account, change: object) => call(account, "rpc/change_usual_plan", { change });
/** More than seven dinners. No week follows that, so the app leaves the week as it is. */
export async function suggestNothing(account: Account) {
  const tooMany = { fisk: 3, vego: 3, kyckling: 3 };
  await planEveryWeek(account, tooMany);
  // Also when this week has recipes already.
  await planWeek(account, tooMany);
}
