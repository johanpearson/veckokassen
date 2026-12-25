import { countedTypes, type Limits, limitsOf, replacementFor, suggest, type SuggestionRequest, wishedStyles } from "@veckokassen/domain";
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

/** Fewer than this is less to choose from than the app promises. */
export const fewestPromised = 10;

export const choicesOf = ({ plan, exclusions: { allergies, dislikes } }: Pick<LoadedWeek, "plan" | "exclusions">) =>
  JSON.stringify([plan.dinners, countedTypes.map((type) => plan[type]), wishedStyles.map((style) => plan[style]), allergies, dislikes]);

interface Asked {
  /** "2026-W53" */
  readonly name: string;
  readonly week: Pick<LoadedWeek, "recipeIds" | "lastWeekIds" | "plan" | "exclusions">;
  readonly recipes: readonly AnyRecipe[];
  readonly seed: number;
  /** Those that somebody has changed from. */
  readonly swappedOut: readonly string[];
}

const requestFor = ({ week: { plan, exclusions, lastWeekIds }, recipes, seed }: Pick<Asked, "week" | "recipes" | "seed">): SuggestionRequest => ({
  recipes: recipes.map((recipe) => ({ id: recipe.id, minutes: recipe.minutes, ingredients: recipe.ingredients, tags: tagsOf(recipe), isSaved: recipe.hearts.length > 0, wasLastWeek: lastWeekIds.includes(recipe.id) })),
  dinners: plan.dinners,
  frequencies: plan,
  styles: plan,
  exclusions,
  seed,
});

/** Without those that somebody has changed from. */
function requestWithout({ swappedOut, ...asked }: Omit<Asked, "name">): SuggestionRequest {
  const request = requestFor(asked);
  return { ...request, recipes: request.recipes.filter(({ id }) => !swappedOut.includes(id)) };
}

/** Why there are few suggestions. The order does not matter, so any seed gives the same. */
export const limitsFor = (asked: Omit<Asked, "name" | "seed">): Limits => limitsOf(requestWithout({ ...asked, seed: 0 }));

/** Returns the recipes for the week too. They are none when there is no week that follows the choices. */
export function suggestionFor(asked: Asked): { readonly suggestion: Suggestion; readonly weekIds: readonly string[] } {
  const { name, week, seed } = asked;
  const found = suggest(requestWithout(asked));
  const { week: weekIds, others } = found === "tooFew" ? { week: [], others: [] } : found;
  const count = weekIds.length + others.length;
  const all = [...new Set([...week.recipeIds, ...weekIds, ...others])];
  const shown = count < fewestPromised ? all : all.slice(0, Math.max(count, week.recipeIds.length));
  return { suggestion: { week: name, choices: choicesOf(week), seed, recipeIds: shown, count }, weekIds };
}

/** The id of the recipe to change to. undefined when there is none. */
export function replacementIn({ recipeId, suggestedIds, ...asked }: Omit<Asked, "name"> & { readonly recipeId: string; readonly suggestedIds: readonly string[] }): string | undefined {
  const { recipeIds } = asked.week;
  return replacementFor(requestFor(asked), { recipeId, isInWeek: recipeIds.includes(recipeId), taken: [...suggestedIds, ...recipeIds, ...asked.swappedOut] });
}
