import type { ShoppingItem } from "@veckokassen/domain";
import type { Marks } from "./checked-items";
import type { ItemsLeft } from "./items-left";
import { shoppingTexts } from "./shopping.texts";

export interface ItemToBuy {
  readonly item: ShoppingItem;
  readonly isChecked: boolean;
}

/** A mark no longer counts when the recipes need another amount. What is at home could be too little. What was bought on an earlier day was for the rest of the week too, so it is enough. */
export function byPlace({ items, earlier }: ItemsLeft, { checked, atHome = {}, removed = {} }: Marks) {
  // Most items have no mark, and to write the quantity is slow.
  const isIn = (marked: typeof checked, item: ShoppingItem) =>
    marked[item.name] !== undefined && [item, ...earlier.filter(({ name }) => name === item.name)].some((each) => marked[item.name] === shoppingTexts.quantity(each));
  const onList = items.filter((item) => !isIn(removed, item));
  return {
    toBuy: onList.filter((item) => !isIn(atHome, item)).map((item): ItemToBuy => ({ item, isChecked: isIn(checked, item) })),
    atHome: onList.filter((item) => isIn(atHome, item)),
  };
}
