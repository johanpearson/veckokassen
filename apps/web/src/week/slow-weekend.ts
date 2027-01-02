import { isSlow, type StyleWishes } from "@veckokassen/domain";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { tagsOf } from "../recipes/tags-of";
import { type Dishes, dayOf } from "./week-days";

/** Nothing is both quick and slow, so then slow food is for the weekend and quick food for the other days. */
export const hasSlowWeekend = ({ snabb, långkok }: StyleWishes) => snabb && långkok;

/** What all the days of the week should have. */
export const everydayWishes = (wishes: StyleWishes): StyleWishes => ({ ...wishes, långkok: wishes.långkok && !hasSlowWeekend(wishes) });

const slowIn = (recipes: readonly AnyRecipe[]) => new Set(recipes.filter((recipe) => isSlow({ tags: tagsOf(recipe) })).map(({ id }) => id));

interface ToShow {
  readonly plan: StyleWishes;
  readonly recipes: readonly AnyRecipe[];
  /** Those in the week, which come first. */
  readonly recipeIds: readonly string[];
}

/** The first ones, and with slow food on the weekend the last of them is slow food when none of the new ones is. */
export function withSlowShown(ids: readonly string[], count: number, { plan, recipes, recipeIds }: ToShow): readonly string[] {
  const slow = hasSlowWeekend(plan) ? slowIn(recipes) : new Set();
  const isNewSlow = (id: string) => slow.has(id) && !recipeIds.includes(id);
  const shown = ids.slice(0, count);
  const found = ids.find(isNewSlow);
  return !found || shown.some(isNewSlow) ? shown : [...ids.slice(0, Math.max(count - 1, recipeIds.length)), found];
}

/** What to change a recipe to. Slow food for the one on the weekend and for a suggestion, and something else for the others. undefined when it does not matter. */
export function isSlowWanted(recipeId: string, { plan, recipeIds, dishes }: Dishes & { readonly plan: StyleWishes }, recipes: readonly AnyRecipe[]): boolean | undefined {
  if (!hasSlowWeekend(plan)) return undefined;
  const day = recipeIds.includes(recipeId) ? dayOf(dishes, recipeId) : undefined;
  return slowIn(recipes).has(recipeId) && (day === undefined || day >= 6);
}
