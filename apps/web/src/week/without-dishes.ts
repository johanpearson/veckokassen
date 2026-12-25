import type { LunchboxDish } from "@veckokassen/domain";

/** What is known about a dish from an earlier time in the week does not count when it is added again. */
export const withoutDishes = (dishes: readonly LunchboxDish[], ids: readonly string[]) => dishes.filter(({ id }) => !ids.includes(id));
