import type { LunchboxDish } from "@veckokassen/domain";
import { tagsOf } from "../recipes/tags-of";
import type { HomeDish } from "./home-dishes";

/** For counting how many each dish has. */
export const lunchboxDishes = (dishes: readonly HomeDish[]): readonly LunchboxDish[] => dishes.map((dish) => ({ id: dish.id, chosen: dish.lunchboxes, isSuitable: tagsOf(dish).includes("matlåda") }));
