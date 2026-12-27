import type { ListRow } from "./list-rows";

/** The row to go on with when an item is put in the basket: the one after it, or else the one before. Its own key when it was the last one. */
export function nextToBuy(toBuy: readonly ListRow[], key: string): string {
  const left = toBuy.filter(({ isChecked }) => !isChecked).map((row) => row.key);
  const place = left.indexOf(key);
  return left[place + 1] ?? left[place - 1] ?? key;
}
