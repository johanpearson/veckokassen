import { weekOf, weeksBefore } from "../week/iso-week";

/** Only what had a price, which nothing has on the other lists than Mat. */
export interface PricedPurchase {
  readonly bought_on: string;
  readonly kronor: number;
}

export interface WeekCost {
  readonly week: string;
  /** undefined when nothing with a price was bought. */
  readonly kronor: number | undefined;
}

export const weeksShown = 4;

/** This week and those before it, the latest last. Empty when none of them has a price. */
export function weekCosts(purchases: readonly PricedPurchase[], today: Date): readonly WeekCost[] {
  // Noon is the same day in every time zone that the phone can have.
  const byWeek = Map.groupBy(purchases, ({ bought_on }) => weekOf(new Date(`${bought_on}T12:00`)));
  const thisWeek = weekOf(today);
  const weeks = [...weeksBefore(thisWeek, weeksShown - 1).toReversed(), thisWeek];
  const costs = weeks.map((week) => ({ week, kronor: byWeek.get(week)?.reduce((sum, { kronor }) => sum + kronor, 0) }));
  return costs.some(({ kronor }) => kronor !== undefined) ? costs : [];
}
