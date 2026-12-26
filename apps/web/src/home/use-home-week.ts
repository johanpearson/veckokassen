import { byPlace } from "../shopping/by-place";
import { listPrices } from "../shopping/store-choice";
import { useShoppingList } from "../shopping/use-shopping-list";
import { useHomeClearing } from "./use-home-clearing";

/** The week as the phone's own copy of the shopping list has it, so that Hem works without a network. */
export function useHomeWeek(name: string) {
  const { list, marks, outcome, hasNetwork, refresh } = useShoppingList(name);
  const { clearing, problem } = useHomeClearing({ name, list, refresh });
  const dishes = list?.dishes;
  const recipeIds = dishes?.map(({ id }) => id) ?? [];

  const { toBuy } = byPlace(list?.items ?? [], marks);
  const { choice, cost } = listPrices(toBuy.map(({ item }) => item), list?.stores);
  const left = toBuy.filter(({ isChecked }) => !isChecked);
  return { name, list, dishes, recipeIds, clearing, problem, hasNetwork, isUnreachable: outcome === "unreachable", left, kronor: cost.toBuy, hasStorePrices: choice !== undefined };
}
export type HomeWeek = ReturnType<typeof useHomeWeek>;
