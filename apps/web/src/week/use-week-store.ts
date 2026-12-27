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

/** Whose prices the shopping list has for the week. undefined until they are known. */
export function useWeekStore({ week, recipes, suggestion }: Asked) {
  const { plan, recipeIds, dishes, atHome, stores, withoutStore } = week;
  return useMemo(() => (plan && recipes ? storeIn({ plan, recipeIds, dishes, atHome, stores }, { recipes, suggestion }) ?? withoutStore : undefined), [plan, recipeIds, dishes, atHome, stores, withoutStore, recipes, suggestion]);
}
