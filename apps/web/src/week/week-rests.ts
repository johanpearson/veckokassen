import { portionsFor, usedUp } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { weekLunchboxes } from "./week-lunchboxes";

/** The names of the wares, by the id of the recipe. */
export type Rests = ReadonlyMap<string, readonly string[]>;

/** The fresh wares that each recipe uses the rest of. In the week the earlier days open the packages. */
export function restsIn(week: Pick<Week, "recipeIds" | "dishes" | "plan">, recipes: readonly SavedRecipe[]): Rests {
  const { plan, recipeIds = [] } = week;
  if (!plan) return new Map();
  const { inDish } = weekLunchboxes(week, recipes);
  const dishOf = (recipe: SavedRecipe) => ({ recipe, portions: portionsFor(plan, inDish.get(recipe.id)) });
  const dishes = recipeIds.map((id) => recipes.filter((recipe) => recipe.id === id).map(dishOf));
  const before = ({ id }: SavedRecipe) => (recipeIds.includes(id) ? dishes.slice(0, recipeIds.indexOf(id)) : dishes).flat();
  return new Map(recipes.map((recipe) => [recipe.id, usedUp(dishOf(recipe), before(recipe))] as const).filter(([, wares]) => wares.length > 0));
}
