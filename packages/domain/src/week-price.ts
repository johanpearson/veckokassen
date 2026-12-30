import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { tooManyOfSame } from "./main-ware.ts";
import { kronorWithoutPrice } from "./purchase.ts";
import { recipeCost } from "./recipe-cost.ts";
import { hasWishedStyle } from "./style-wish.ts";
import { weekKronor } from "./week-kronor.ts";

type Week = readonly PlannableRecipe[];

export interface Priced {
  /** For what goes before the price: different main wares and the chosen style. The lower the better. */
  readonly penalty: number;
  readonly kronor: number;
}

/** Each is more than all that comes after it, and the second is more than any week costs. What is left over only decides between weeks with the same sum. */
const [sameMainWare, withoutStyle, leftOver] = [1e9, 1e8, 1e-4];

/** What decides between weeks before hearts do. */
export function pricing(recipes: Week, request: SuggestionRequest) {
  const kronorOf = weekKronor(recipes, request);
  const missing = new Map(recipes.map((recipe) => [recipe, recipeCost(recipe, request.portions, request.store).withoutPrice * kronorWithoutPrice]));
  const others = new Set(recipes.filter((recipe) => !hasWishedStyle(recipe, request.styles)));
  return (week: Week): Priced => {
    const { kronor, freshLeft } = kronorOf(week);
    return {
      penalty: tooManyOfSame(week) * sameMainWare + week.filter((recipe) => others.has(recipe)).length * withoutStyle,
      kronor: week.reduce((sum, recipe) => sum + (recipe.id === request.weekendDish ? 0 : (missing.get(recipe) ?? 0)), kronor + freshLeft * leftOver),
    };
  };
}
