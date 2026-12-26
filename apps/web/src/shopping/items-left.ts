import type { ShoppingItem } from "@veckokassen/domain";
import type { FetchedList } from "./phone-list";

export interface ItemsLeft {
  /** For the dishes from the day and on. */
  readonly items: readonly ShoppingItem[];
  /** The same wares as they were on the days before. */
  readonly earlier: readonly ShoppingItem[];
}

/** What the week needs from a day and on, 1 is Monday. Decided when the list is shown, since the phone can have been without a network since yesterday. */
export const itemsLeft = ({ items, itemsFromDay = [] }: Pick<FetchedList, "items" | "itemsFromDay">, firstDay: number): ItemsLeft => ({
  items: itemsFromDay[firstDay - 1] ?? items,
  earlier: itemsFromDay.slice(0, firstDay - 1).flat(),
});
