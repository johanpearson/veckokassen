import type { ItemToBuy } from "./by-place";

/** The row to go on with when an item is put in the basket: the one after it, or else the one before. The item itself when it was the last one. */
export function nextToBuy(toBuy: readonly ItemToBuy[], name: string): string {
  const left = toBuy.filter(({ isChecked }) => !isChecked).map(({ item }) => item.name);
  const place = left.indexOf(name);
  return left[place + 1] ?? left[place - 1] ?? name;
}
