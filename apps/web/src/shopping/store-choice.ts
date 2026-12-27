import { cheapestFirst, costIn, type ShoppingItem, type StoreSum } from "@veckokassen/domain";
import type { ListStore } from "./list-stores";

export interface StoreChoice extends StoreSum<ListStore> {
  /** The same list in the other stores, the cheapest first. */
  readonly others: readonly StoreSum<ListStore>[];
}

/** The store that the household has chosen for the week, or else the cheapest. undefined when the list only has our own estimates, since the stores would all cost the same. */
export function storeChoice(items: readonly ShoppingItem[], stores: readonly ListStore[] = []): StoreChoice | undefined {
  const sums = cheapestFirst(items, stores);
  const hasPrices = sums.some(({ cost }) => cost.fetched + cost.corrected > 0);
  const chosen = sums.find(({ store }) => store.isForWeek) ?? (hasPrices ? sums[0] : undefined);
  return chosen && items.length > 0 ? { ...chosen, others: sums.filter((other) => other !== chosen) } : undefined;
}

/** What the list costs in that store, or at our own estimates. */
export function listPrices(items: readonly ShoppingItem[], stores: readonly ListStore[] = []) {
  const choice = storeChoice(items, stores);
  return { choice, cost: choice?.cost ?? costIn(items), prices: { store: choice?.store, stores } };
}
