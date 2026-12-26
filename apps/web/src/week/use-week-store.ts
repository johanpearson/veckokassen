import { useMemo } from "react";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import type { Suggestion } from "./suggestion-for";
import { storeIn } from "./week-store";

interface Asked {
  readonly week: Week;
  /** Every recipe. undefined until they are loaded. */
  readonly recipes: readonly SavedRecipe[] | undefined;
  readonly suggestion?: Suggestion;
}

/** The store that the shopping list has for the week. undefined when the prices are our own estimates. */
export function useWeekStore({ week, recipes, suggestion }: Asked) {
  const { plan, recipeIds, dishes, atHome, stores } = week;
  return useMemo(() => (plan && recipes ? storeIn({ plan, recipeIds, dishes, atHome, stores }, { recipes, suggestion }) : undefined), [plan, recipeIds, dishes, atHome, stores, recipes, suggestion]);
}
