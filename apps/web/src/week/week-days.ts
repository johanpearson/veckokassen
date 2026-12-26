import type { LunchboxDish } from "@veckokassen/domain";
import { withoutDishes } from "./without-dishes";

/** A dish on its day. 1 is Monday. Without a day the week has more dishes than days. */
export interface WeekDish extends LunchboxDish {
  readonly day?: number | null | undefined;
}

export interface Dishes {
  /** In the order of the days. */
  readonly recipeIds: readonly string[];
  readonly dishes: readonly WeekDish[];
}

export const dayOf = (dishes: readonly WeekDish[], id: string): number | undefined => dishes.find((dish) => dish.id === id)?.day ?? undefined;

/** The dishes are there, on their days. */
export function withDishes({ recipeIds, dishes }: Dishes, added: readonly WeekDish[]): Dishes {
  const ids = added.map(({ id }) => id);
  const all = [...withoutDishes(dishes, ids), ...added];
  const placeOf = (id: string) => dayOf(all, id) ?? Number.MAX_VALUE;
  return { recipeIds: [...new Set([...recipeIds, ...ids])].toSorted((a, b) => placeOf(a) - placeOf(b)), dishes: all };
}
