import { cheapestFirst, costIn, purchaseIn, type ShoppingItem, type StoreSum } from "@veckokassen/domain";
import type { ListPrices, ListStore, PriceSource } from "./list-stores";
import { savedIn } from "./saved-in";

export interface StoreChoice extends StoreSum<ListStore> {
  /** The same list in the other stores, the cheapest first. */
  readonly others: readonly StoreSum<ListStore>[];
  /** In kronor, compared with the next cheapest. undefined when the shown store is not the cheapest, or when the comparison is not certain. */
  readonly saved: number | undefined;
}

/** The store that the household has chosen for the week, or else the cheapest. undefined when the list only has our own estimates and what the household has paid without a store, since the stores would all cost the same. */
export function storeChoice(items: readonly ShoppingItem[], stores: readonly ListStore[] = []): StoreChoice | undefined {
  const sums = cheapestFirst(items, stores);
  const hasPrices = sums.some(({ store, cost }) => cost.fetched > 0 || items.some((item) => store.correctedPrices?.[item.name] !== undefined && purchaseIn(item, store)));
  const chosen = sums.find(({ store }) => store.isForWeek) ?? (hasPrices ? sums[0] : undefined);
  return chosen && items.length > 0 ? { ...chosen, others: sums.filter((other) => other !== chosen), saved: chosen === sums[0] ? savedIn(items, sums) : undefined } : undefined;
}

/** Where a price can be corrected: in the store that the list is for, or in all of them when none is suggested. Without a store only when the household has none. */
function sourcesToCorrect(store: PriceSource, { stores, withoutStore }: ListPrices): readonly PriceSource[] {
  if (store.chain) return [store];
  return stores.length > 0 || !withoutStore ? stores : [withoutStore];
}

const onlyEstimates: PriceSource = { hasCard: false, prices: [] };

/** What the list costs in that store, or at what the household has paid without one and our own estimates. */
export function listPrices(items: readonly ShoppingItem[], { stores = [], withoutStore }: Partial<ListPrices> = {}) {
  const choice = storeChoice(items, stores);
  const store: PriceSource = choice?.store ?? withoutStore ?? onlyEstimates;
  return { choice, cost: choice?.cost ?? costIn(items, store), prices: { store, sources: sourcesToCorrect(store, { stores, withoutStore }) } };
}
