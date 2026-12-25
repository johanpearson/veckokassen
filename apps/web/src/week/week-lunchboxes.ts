import { type LunchboxDish, type Lunchboxes, lunchboxesIn } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { tagsOf } from "../recipes/tags-of";
import type { Week } from "./use-week";

type Dishes = Pick<Week, "recipeIds" | "dishes">;

/** The week's recipes. The given ones can be newer than what was loaded with the week. */
export const dishesIn = ({ recipeIds = [], dishes = [] }: Dishes, recipes: readonly SavedRecipe[]): readonly LunchboxDish[] =>
  recipeIds.map((id) => {
    const recipe = recipes.find((each) => each.id === id);
    const dish = dishes.find((each) => each.id === id) ?? { id, isSuitable: false };
    return recipe ? { ...dish, isSuitable: tagsOf(recipe).includes("matlåda") } : dish;
  });

export const weekLunchboxes = (week: Dishes & Pick<Week, "plan">, recipes: readonly SavedRecipe[]): Lunchboxes => lunchboxesIn(week.plan?.lunchboxes ?? 0, dishesIn(week, recipes));
