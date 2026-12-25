import { type LunchboxDish, lunchboxesIn } from "./lunchboxes.ts";

interface Asked {
  readonly wanted: number;
  readonly dishes: readonly LunchboxDish[];
  readonly id: string;
}

/** The most that somebody can choose for the dish. Those that the app has suggested for another dish can be taken from it. */
export function maxLunchboxes({ wanted, dishes, id }: Asked): number {
  const { inDish } = lunchboxesIn(wanted, dishes);
  const others = dishes.filter((dish) => dish.id !== id && dish.chosen !== undefined);
  // What they have, and not what was chosen, since the household can want fewer than before.
  return others.reduce((left, other) => left - (inDish.get(other.id) ?? 0), wanted);
}
