import { listPrices } from "../shopping/store-choice";
import { useShoppingList } from "../shopping/use-shopping-list";
import { dishesOf } from "./home-dishes";
import { useHomeChanges } from "./use-home-changes";
import { usePlannedLunchboxes } from "./use-planned-lunchboxes";

/** The week as the phone's own copy of the shopping list has it, so that Hem works without a network. */
export function useHomeWeek(name: string) {
  const { list, toBuy, outcome, hasNetwork, refresh } = useShoppingList(name);
  const changes = useHomeChanges({ name, list, refresh });
  const lunchboxes = usePlannedLunchboxes({ name, list, refresh });
  const dishes = list?.dishes && dishesOf(list);
  const recipeIds = dishes?.map(({ id }) => id) ?? [];

  const { choice, cost } = listPrices(toBuy.map(({ item }) => item), list);
  const left = toBuy.filter(({ isChecked }) => !isChecked);
  return { name, list, dishes, recipeIds, ...changes, lunchboxes, hasNetwork, isUnreachable: outcome === "unreachable", left, kronor: cost.toBuy, hasStorePrices: choice !== undefined };
}
export type HomeWeek = ReturnType<typeof useHomeWeek>;
