import { bestFirst, countedTypes, fewestPromised, type Limits, limitsOf, portionsFor, replacementFor, suggest, type SuggestionRequest, wishedStyles } from "@veckokassen/domain";
import { isReserve } from "../recipes/is-reserve";
import { isNew } from "../recipes/receptapi";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { tagsOf } from "../recipes/tags-of";
import type { LoadedWeek } from "./week-recipes";

/** What Välj recept shows, until the screen is opened again from Veckan. */
export interface Suggestion {
  readonly week: string;
  /** The choices that it follows. */
  readonly choices: string;
  readonly seed: number;
  /** Those that were in the week already come first. */
  readonly recipeIds: readonly string[];
  /** How many of the recipes that follow the choices. 0 when they are too few for a week. */
  readonly count: number;
}

export const choicesOf = ({ plan, exclusions: { allergies, dislikes } }: Pick<LoadedWeek, "plan" | "exclusions">) =>
  JSON.stringify([plan.dinners, countedTypes.map((type) => plan[type]), wishedStyles.map((style) => plan[style]), plan.priceLevel === "cheapest", allergies, dislikes]);

export interface Asked {
  /** "2026-W53" */
  readonly name: string;
  readonly week: Pick<LoadedWeek, "recipeIds" | "lastWeekIds" | "plan" | "exclusions">;
  readonly recipes: readonly AnyRecipe[];
  readonly seed: number;
  /** Those that somebody has changed from. */
  readonly swappedOut: readonly string[];
}

const requestFor = ({ week: { plan, exclusions, lastWeekIds, recipeIds }, recipes, seed }: Pick<Asked, "week" | "recipes" | "seed">): SuggestionRequest => ({
  recipes: recipes.map((recipe) => ({ id: recipe.id, minutes: recipe.minutes, servings: recipe.servings, ingredients: recipe.ingredients, statedAllergies: recipe.statedAllergies, tags: tagsOf(recipe), isSaved: recipe.hearts.length > 0, isNew: isNew(recipe, Date.now()), isReserve: isReserve(recipe), wasLastWeek: lastWeekIds.includes(recipe.id) })),
  dinners: plan.dinners,
  frequencies: plan,
  styles: plan,
  exclusions,
  seed,
  isCheapest: plan.priceLevel === "cheapest",
  portions: portionsFor(plan),
  lunchboxes: plan.lunchboxes,
  inWeek: recipeIds,
});

/** Without those that somebody has changed from. */
export function requestWithout({ swappedOut, ...asked }: Omit<Asked, "name">): SuggestionRequest {
  const request = requestFor(asked);
  return { ...request, recipes: request.recipes.filter(({ id }) => !swappedOut.includes(id)) };
}

/** Why there are few suggestions. The order does not matter, so any seed gives the same. */
export const limitsFor = (asked: Omit<Asked, "name" | "seed">): Limits => limitsOf(requestWithout({ ...asked, seed: 0 }));

/** The cheapest first, also among those that are in the week already. */
function cheapestFirst(ids: readonly string[], request: SuggestionRequest): readonly string[] {
  const inOrder = request.recipes.filter(({ id }) => ids.includes(id)).toSorted(bestFirst(request));
  return [...new Set([...inOrder.map(({ id }) => id), ...ids])];
}

/** Returns the recipes for the week too. They are none when there is no week that follows the choices. */
export function suggestionFor(asked: Asked): { readonly suggestion: Suggestion; readonly weekIds: readonly string[] } {
  const { name, week, seed } = asked;
  const request = requestWithout(asked);
  const found = suggest(request);
  const { week: weekIds, others } = found === "tooFew" ? { week: [], others: [] } : found;
  const count = weekIds.length + others.length;
  const reserve = new Set(request.recipes.filter((recipe) => recipe.isReserve).map(({ id }) => id));
  // A week that has recipes is not filled, so nothing from the reserve is needed before the others.
  const suggested = week.recipeIds.length === 0 ? [...weekIds, ...others] : [...weekIds, ...others].toSorted((a, b) => Number(reserve.has(a)) - Number(reserve.has(b)));
  const all = [...new Set([...week.recipeIds, ...suggested])];
  const shown = count < fewestPromised ? all : all.slice(0, Math.max(count, week.recipeIds.length));
  return { suggestion: { week: name, choices: choicesOf(week), seed, recipeIds: request.isCheapest ? cheapestFirst(shown, request) : shown, count }, weekIds };
}

/** The id of the recipe to change to. undefined when there is none. */
export function replacementIn({ recipeId, suggestedIds, ...asked }: Omit<Asked, "name"> & { readonly recipeId: string; readonly suggestedIds: readonly string[] }): string | undefined {
  const { recipeIds } = asked.week;
  return replacementFor(requestFor(asked), { recipeId, isInWeek: recipeIds.includes(recipeId), taken: [...suggestedIds, ...recipeIds, ...asked.swappedOut] });
}
