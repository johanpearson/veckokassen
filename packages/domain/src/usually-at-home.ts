import { freshWares } from "./fresh-wares.ts";
import { productFor } from "./products.ts";

export interface HomeHistory {
  /** One for each ware and week that the household has said something about. Only then do we know that the ware was on the list. */
  readonly marks: readonly { readonly item: string; readonly week: string; readonly isAtHome: boolean }[];
  /** The one that is shown. Only those before it count. */
  readonly week: string;
}

const timesCounted = 4;
const fewestAtHome = 2;

/** Bread is with the pantry in the shop, but it does not last. */
const lasts = (name: string) => productFor(name)?.group === "pantry" && !freshWares.has(name);

/** The wares that the household can be asked about all at once, since they were at home at least two of the latest four times. */
export function usuallyAtHome({ marks, week: shown }: HomeHistory): string[] {
  const before = marks.filter(({ item, week }) => week < shown && lasts(item)).toSorted((a, b) => b.week.localeCompare(a.week));
  return [...Map.groupBy(before, ({ item }) => item)]
    .filter(([, times]) => times.slice(0, timesCounted).filter(({ isAtHome }) => isAtHome).length >= fewestAtHome)
    .map(([item]) => item);
}
