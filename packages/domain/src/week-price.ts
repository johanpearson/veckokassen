import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { tooManyOfSame } from "./main-ware.ts";
import { kronorWithoutPrice } from "./purchase.ts";
import { itemsIn } from "./recipe-cost.ts";
import { withoutStock } from "./stock.ts";
import { costIn } from "./store-purchase.ts";
import { hasWishedStyle } from "./style-wish.ts";
import { usingUp } from "./use-up.ts";
import { rememberedWeeks } from "./last-resort.ts";
import { weekKronor } from "./week-kronor.ts";

type Week = readonly PlannableRecipe[];

export interface Priced {
  /** For what goes before the price: different main wares, what is to be used up, what the household had lately and the chosen style. The lower the better. */
  readonly penalty: number;
  readonly kronor: number;
}

/** Each is more than all that comes after it, and the fourth is more than any week costs. What is left over only decides between weeks with the same sum. */
const [sameMainWare, notUsedUp, eatenLately, withoutStyle, leftOver] = [1e12, 1e11, 1e9, 1e8, 1e-4];

/** What decides between weeks before hearts do. */
export function pricing(recipes: Week, request: SuggestionRequest) {
  const kronorOf = weekKronor(recipes, request);
  const missing = new Map(recipes.map((recipe) => [recipe, costIn(withoutStock(itemsIn(recipe, request.portions), request.stock ?? []).items, request.store).withoutPrice * kronorWithoutPrice]));
  const others = new Set(recipes.filter((recipe) => !hasWishedStyle(recipe, request.styles)));
  const { unusedIn } = usingUp(request.useUp);
  return (week: Week): Priced => {
    const { kronor, freshLeft } = kronorOf(week);
    return {
      penalty: tooManyOfSame(week) * sameMainWare + unusedIn(week).length * notUsedUp + week.reduce((sum, { weeksAgo }) => sum + (weeksAgo ? rememberedWeeks.length + 1 - weeksAgo : 0), 0) * eatenLately + week.filter((recipe) => others.has(recipe)).length * withoutStyle,
      kronor: week.reduce((sum, recipe) => sum + (recipe.id === request.weekendDish ? 0 : (missing.get(recipe) ?? 0)), kronor + freshLeft * leftOver),
    };
  };
}
