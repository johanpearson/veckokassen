import type { Dishes, WeekDish } from "./week-days";

/** What is known about a dish from an earlier time in the week does not count when it is added again. */
export const withoutDishes = (dishes: readonly WeekDish[], ids: readonly string[]) => dishes.filter(({ id }) => !ids.includes(id));

export const withoutIds = ({ recipeIds, dishes }: Dishes, ids: readonly string[]): Dishes => ({ recipeIds: recipeIds.filter((id) => !ids.includes(id)), dishes: withoutDishes(dishes, ids) });
