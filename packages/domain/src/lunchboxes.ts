export interface LunchboxDish {
  readonly id: string;
  /** Good as a lunch box, so the app can suggest it. */
  readonly isSuitable: boolean;
  /** What somebody has chosen. Without it the app decides. */
  readonly chosen?: number | undefined;
}

export interface Lunchboxes {
  /** Only the dishes that have any. */
  readonly inDish: ReadonlyMap<string, number>;
  /** How many that no dish has. */
  readonly withoutDish: number;
}

/** Chosen ones first, in the order of the week. The rest come from the first suitable dish that nobody has chosen for. */
export function lunchboxesIn(wanted: number, dishes: readonly LunchboxDish[]): Lunchboxes {
  const inDish = new Map<string, number>();
  let left = wanted;
  const place = ({ id }: LunchboxDish, lunchboxes: number) => {
    const placed = Math.min(lunchboxes, left);
    if (placed > 0) inDish.set(id, placed);
    left -= placed;
  };
  for (const dish of dishes) place(dish, dish.chosen ?? 0);
  const suggested = dishes.find(({ isSuitable, chosen }) => isSuitable && chosen === undefined);
  if (suggested) place(suggested, left);
  return { inDish, withoutDish: left };
}
