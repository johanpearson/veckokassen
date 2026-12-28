import { purchaseIn, type ShoppingItem, type StoreSum } from "@veckokassen/domain";
import type { ListStore } from "./list-stores";

/** A sum without a ware that the other one has a price for looks lower than it is. */
const haveSameWares = (items: readonly ShoppingItem[], sums: readonly StoreSum<ListStore>[]) =>
  items.every((item) => new Set(sums.map(({ store }) => purchaseIn(item, store) !== undefined)).size === 1);

/** In kronor, from the cheapest store to the next one. undefined when nothing is saved, or when that is not certain. */
export function savedIn(items: readonly ShoppingItem[], sums: readonly StoreSum<ListStore>[]): number | undefined {
  const compared = sums.slice(0, 2);
  const [cheapest, next] = compared;
  if (!cheapest || !next) return undefined;
  const isCertain = !compared.some(({ isUncertain }) => isUncertain) && haveSameWares(items, compared);
  const kronor = next.cost.toBuy - cheapest.cost.toBuy;
  return isCertain && kronor >= 1 ? kronor : undefined;
}
