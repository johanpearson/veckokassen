export interface BoughtHistory {
  readonly purchases: readonly { readonly item: string; readonly week: string }[];
  /** This week and those before it, weeksCounted in all. */
  readonly weeks: readonly string[];
  /** What the household watches already or has said no to. */
  readonly answered: readonly string[];
}

export interface OftenBought {
  readonly ware: string;
  /** In how many of the weeks. */
  readonly weeks: number;
}

export const weeksCounted = 8;
const fewestWeeks = 5;

/** What the household buys regularly and can be asked to watch, the most common first. */
export function boughtOften({ purchases, weeks, answered }: BoughtHistory): OftenBought[] {
  const counted = purchases.filter(({ item, week }) => weeks.includes(week) && !answered.includes(item));
  return [...Map.groupBy(counted, ({ item }) => item)]
    .map(([ware, same]) => ({ ware, weeks: new Set(same.map(({ week }) => week)).size }))
    .filter((often) => often.weeks >= fewestWeeks)
    .sort((a, b) => b.weeks - a.weeks || a.ware.localeCompare(b.ware, "sv"));
}
