import { useMemo } from "react";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { swappedOut } from "./swapped-out";
import type { Week } from "./use-week";
import { budgetOf } from "./week-budget";

/** undefined without a budget, and for an empty week. */
export function useBudget({ week, recipes }: { readonly week: Week; readonly recipes: readonly AnyRecipe[] }) {
  const { plan, recipeIds, dishes, recentWeeks, exclusions, atHome, stores, withoutStore } = week;
  // As text, so that it is the same until something is swapped.
  const swapped = swappedOut(week).join();
  return useMemo(() => {
    if (!plan) return undefined;
    const hasSum = plan.priceLevel === "budget" && recipeIds.length > 0;
    return hasSum ? budgetOf({ week: { plan, recipeIds, dishes, recentWeeks, exclusions, atHome, stores, withoutStore }, recipes, swappedOut: swapped.split(",") }) : undefined;
  }, [plan, recipeIds, dishes, recentWeeks, exclusions, atHome, stores, withoutStore, recipes, swapped]);
}
