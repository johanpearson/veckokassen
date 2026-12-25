import { suggest } from "@veckokassen/domain";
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

export const choicesOf = ({ plan: { dinners, fisk, vego, kyckling, nöt, fläsk }, exclusions: { allergies, dislikes } }: Pick<LoadedWeek, "plan" | "exclusions">) =>
  JSON.stringify([dinners, fisk, vego, kyckling, nöt, fläsk, allergies, dislikes]);

interface Asked {
  /** "2026-W53" */
  readonly name: string;
  readonly week: Pick<LoadedWeek, "recipeIds" | "lastWeekIds" | "plan" | "exclusions">;
  readonly recipes: readonly AnyRecipe[];
  readonly seed: number;
}

/** Returns the recipes for the week too. They are none when there is no week that follows the choices. */
export function suggestionFor({ name, week, recipes, seed }: Asked): { readonly suggestion: Suggestion; readonly weekIds: readonly string[] } {
  const { plan, exclusions, recipeIds, lastWeekIds } = week;
  const found = suggest({
    recipes: recipes.map((recipe) => ({ id: recipe.id, ingredients: recipe.ingredients, tags: tagsOf(recipe), isSaved: recipe.hearts.length > 0, wasLastWeek: lastWeekIds.includes(recipe.id) })),
    dinners: plan.dinners,
    frequencies: plan,
    exclusions,
    seed,
  });
  const { week: weekIds, others } = found === "tooFew" ? { week: [], others: [] } : found;
  const count = weekIds.length + others.length;
  const shown = [...new Set([...recipeIds, ...weekIds, ...others])].slice(0, Math.max(count, recipeIds.length));
  return { suggestion: { week: name, choices: choicesOf(week), seed, recipeIds: shown, count }, weekIds };
}
