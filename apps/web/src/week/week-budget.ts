import { type CheaperSwap, cheaperSwaps, costOf } from "@veckokassen/domain";
import type { AnyRecipe, SavedRecipe } from "../recipes/saved-recipes";
import { byPlace } from "../shopping/by-place";
import { requestWithout } from "./suggestion-for";
import { itemsFor } from "./week-items";
import { dishesIn } from "./week-lunchboxes";
import type { LoadedWeek } from "./week-recipes";

export interface CheaperRecipe {
  readonly from: SavedRecipe;
  readonly to: SavedRecipe;
  /** How much less the shopping list costs. */
  readonly kronor: number;
}

export interface WeekBudget {
  /** What the shopping list says without the stores' prices. */
  readonly kronor: number;
  /** Below 0 when the week costs more than the budget. */
  readonly left: number;
  /** How many items that are not in the sum. */
  readonly withoutPrice: number;
  /** Those that lower the sum the most. Only when the week costs too much. */
  readonly swaps: readonly CheaperRecipe[];
}

interface Asked {
  readonly week: Omit<LoadedWeek, "problem">;
  /** Also those that the household leaves out, since one can be in the week already. */
  readonly recipes: readonly AnyRecipe[];
  /** One can have been chosen again. */
  readonly swappedOut: readonly string[];
}

function withRecipes({ from, to, kronor }: CheaperSwap, recipes: readonly SavedRecipe[]): CheaperRecipe[] {
  const [before, after] = [from, to].map((id) => recipes.find((recipe) => recipe.id === id));
  return before && after ? [{ from: before, to: after, kronor }] : [];
}

/** How the week's shopping list fits the budget. */
export function budgetOf({ week, recipes, swappedOut }: Asked): WeekBudget {
  const { plan, recipeIds, dishes, atHome } = week;
  const listFor = (ids: readonly string[]) => {
    const { items, lunchboxesWithoutDish } = itemsFor({ recipes, dishes: dishesIn({ recipeIds: ids, dishes }, recipes), plan });
    return { ...costOf(byPlace(items, { checked: {}, atHome }).toBuy.map(({ item }) => item)), lunchboxesWithoutDish };
  };
  const { toBuy, withoutPrice, lunchboxesWithoutDish } = listFor(recipeIds);
  const left = plan.budget - toBuy;
  const kronorFor = (ids: readonly string[]) => {
    const list = listFor(ids);
    return list.lunchboxesWithoutDish > lunchboxesWithoutDish ? undefined : list.toBuy;
  };
  const swaps = left < 0 ? cheaperSwaps(requestWithout({ week, recipes, swappedOut: swappedOut.filter((id) => !recipeIds.includes(id)), seed: 0 }), { week: recipeIds, kronorFor }) : [];
  return { kronor: toBuy, left, withoutPrice, swaps: swaps.flatMap((swap) => withRecipes(swap, recipes)) };
}
