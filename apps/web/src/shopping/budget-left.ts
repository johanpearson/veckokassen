import { costIn, type ShoppingItem, type StoreWithPrices } from "@veckokassen/domain";
import type { FetchedList } from "./phone-list";

interface Spent {
  readonly wholeWeek: readonly ShoppingItem[];
  readonly store: StoreWithPrices | undefined;
}

/** In kronor. */
export interface BudgetLeft {
  /** Below 0 when the week costs more than the budget. */
  readonly left: number;
  /** What the dish on the weekend costs, when it may cost more. The budget is for the rest. */
  readonly beside: number;
}

/** What one dish costs alone, without what the household has at home. */
export const besideBudget = (items: readonly ShoppingItem[], { wholeWeek, store }: Spent) => costIn(items.filter(({ name }) => wholeWeek.some((item) => item.name === name)), store).toBuy;

/** When the household has a budget. It is for the whole week, also when some of its days have passed. */
export function budgetLeft({ budget, dearerItems = [] }: Partial<FetchedList>, spent: Spent): BudgetLeft | undefined {
  if (!budget) return undefined;
  const beside = besideBudget(dearerItems, spent);
  return { left: budget + beside - costIn(spent.wholeWeek, spent.store).toBuy, beside };
}
