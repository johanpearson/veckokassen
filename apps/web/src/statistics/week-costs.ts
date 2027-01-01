import { isFood } from "@veckokassen/domain";
import { weekOf, weekOfDay, weeksBefore } from "../week/iso-week";

/** Only what had a price, which nothing has on the other lists than Mat. */
export interface PricedPurchase {
  /** The name on the list. */
  readonly item: string;
  readonly bought_on: string;
  readonly kronor: number;
}

export interface WeekCost {
  readonly week: string;
  /** undefined when no food with a price was bought. */
  readonly kronor: number | undefined;
}

export const weeksShown = 4;

/** What the food cost this week and those before it, the latest last. From the first that has a price, or a new household would see mostly empty weeks. Empty when none of them has food with a price. */
export function weekCosts(purchases: readonly PricedPurchase[], today: Date): readonly WeekCost[] {
  const byWeek = Map.groupBy(purchases.filter(({ item }) => isFood(item)), ({ bought_on }) => weekOfDay(bought_on));
  const thisWeek = weekOf(today);
  const weeks = [...weeksBefore(thisWeek, weeksShown - 1).toReversed(), thisWeek];
  const costs = weeks.map((week) => ({ week, kronor: byWeek.get(week)?.reduce((sum, { kronor }) => sum + kronor, 0) }));
  const first = costs.findIndex(({ kronor }) => kronor !== undefined);
  return first < 0 ? [] : costs.slice(first);
}
