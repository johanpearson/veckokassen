import { costIn, type ShoppingItem, type StoreWithPrices } from "@veckokassen/domain";
import type { FetchedList } from "./phone-list";

interface Spent {
  readonly wholeWeek: readonly ShoppingItem[];
  readonly store: StoreWithPrices | undefined;
}

/** In kronor, when the household has a budget. It is for the whole week, also when some of its days have passed. */
export const budgetLeft = (list: FetchedList | undefined, { wholeWeek, store }: Spent) => list?.budget && list.budget - costIn(wholeWeek, store).toBuy;
