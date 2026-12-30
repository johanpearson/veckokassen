import { costIn, type ShoppingItem, type StoreWithPrices } from "@veckokassen/domain";
import type { FetchedList } from "./phone-list";

interface Spent {
  readonly wholeWeek: readonly ShoppingItem[];
  readonly store: StoreWithPrices | undefined;
}

/** In kronor. */
export interface BudgetLeft {
  /** Below 0 when the week, without the dish on the weekend that may cost more, costs more than the budget. */
  readonly left: number;
  /** What that dish costs alone. 0 when there is none. */
  readonly weekendKronor: number;
}

/** When the household has a budget. It is for the whole week, also when some of its days have passed. */
export function budgetLeft({ budget, dearerItems = [] }: Pick<Partial<FetchedList>, "budget" | "dearerItems">, { wholeWeek, store }: Spent): BudgetLeft | undefined {
  if (!budget) return undefined;
  // What is at home is not in the week's sum either.
  const weekendKronor = costIn(dearerItems.filter(({ name }) => wholeWeek.some((item) => item.name === name)), store).toBuy;
  return { left: budget + weekendKronor - costIn(wholeWeek, store).toBuy, weekendKronor };
}
