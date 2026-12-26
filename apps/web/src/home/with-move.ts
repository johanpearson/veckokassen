import type { Move } from "../week/week-recipes";
import type { HomeDish } from "./home-dishes";

/** The dish that is there already gets the day that the moved one had. */
export function withMove(dishes: readonly HomeDish[], { recipeId: id, day }: Omit<Move, "week">): readonly HomeDish[] {
  const before = dishes.find((dish) => dish.id === id)?.day ?? null;
  return dishes.map((dish) => {
    if (dish.id === id) return { ...dish, day };
    return dish.day === day ? { ...dish, day: before } : dish;
  });
}
