import type { ShoppingItem } from "@veckokassen/domain";
import type { Marks } from "./checked-items";
import { shoppingTexts } from "./shopping.texts";

export interface ItemToBuy {
  readonly item: ShoppingItem;
  readonly isChecked: boolean;
}

/** A mark no longer counts when the recipes need another amount. What is at home could be too little. */
export function byPlace(items: readonly ShoppingItem[], { checked, atHome = {} }: Marks) {
  // Most items have no mark, and to write the quantity is slow.
  const isIn = (marked: typeof checked, item: ShoppingItem) => marked[item.name] !== undefined && marked[item.name] === shoppingTexts.quantity(item);
  return {
    toBuy: items.filter((item) => !isIn(atHome, item)).map((item): ItemToBuy => ({ item, isChecked: isIn(checked, item) })),
    atHome: items.filter((item) => isIn(atHome, item)),
  };
}
