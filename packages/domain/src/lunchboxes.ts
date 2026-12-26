export interface LunchboxDish {
  readonly id: string;
  /** Good as a lunch box, so the app gives it one before the others. */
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

/** Chosen ones first, in the order of the week. The rest go one at a time to the dishes that nobody has chosen for: in each round first to the suitable ones, then to the others. */
export function lunchboxesIn(wanted: number, dishes: readonly LunchboxDish[]): Lunchboxes {
  const inDish = new Map<string, number>();
  let left = wanted;
  const place = ({ id }: LunchboxDish, lunchboxes: number) => {
    const placed = Math.min(lunchboxes, left);
    if (placed > 0) inDish.set(id, (inDish.get(id) ?? 0) + placed);
    left -= placed;
  };
  for (const dish of dishes) place(dish, dish.chosen ?? 0);
  const free = dishes.filter(({ chosen }) => chosen === undefined);
  const inTurn = [...free.filter(({ isSuitable }) => isSuitable), ...free.filter(({ isSuitable }) => !isSuitable)];
  while (left > 0 && inTurn.length > 0) for (const dish of inTurn) place(dish, 1);
  return { inDish, withoutDish: left };
}
