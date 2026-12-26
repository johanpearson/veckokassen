import { type CheaperSwap, cheaperSwaps } from "@veckokassen/domain";
import type { AnyRecipe, SavedRecipe } from "../recipes/saved-recipes";
import { requestWithout } from "./suggestion-for";
import type { LoadedWeek } from "./week-recipes";
import { weekList } from "./week-store";

export interface CheaperRecipe {
  readonly from: SavedRecipe;
  readonly to: SavedRecipe;
  /** How much less the shopping list costs in the same store. */
  readonly kronor: number;
}

export interface WeekBudget {
  /** What the shopping list says. */
  readonly kronor: number;
  /** Below 0 when the week costs more than the budget. */
  readonly left: number;
  /** How many items that are not in the sum. */
  readonly withoutPrice: number;
  /** Those that lower the sum the most. Only when the week costs too much. */
  readonly swaps: readonly CheaperRecipe[];
}

interface Asked {
  readonly week: Omit<LoadedWeek, "problem" | "firstDay">;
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
  const { plan, recipeIds } = week;
  const { store, cost } = weekList(week, recipes);
  const left = plan.budget - cost.toBuy;
  // A recipe that comes back to the week has no chosen lunch boxes.
  const dishes = week.dishes.filter(({ id }) => recipeIds.includes(id));
  // In the same store. Another one could look cheaper only because it lacks a price.
  const kronorFor = (ids: readonly string[]) => weekList({ ...week, stores: store ? [store] : [], recipeIds: ids, dishes }, recipes).cost.toBuy;
  const swaps = left < 0 ? cheaperSwaps(requestWithout({ week, recipes, swappedOut: swappedOut.filter((id) => !recipeIds.includes(id)), seed: 0 }), { week: recipeIds, kronorFor }) : [];
  return { kronor: cost.toBuy, left, withoutPrice: cost.withoutPrice, swaps: swaps.flatMap((swap) => withRecipes(swap, recipes)) };
}
