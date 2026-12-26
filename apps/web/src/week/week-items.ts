import { type Eaters, forPortions, lunchboxesIn, portionsFor, type ShoppingItem, shoppingList } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { WeekDish } from "./week-days";

interface Dinners {
  readonly recipes: readonly SavedRecipe[];
  /** The week's recipes. */
  readonly dishes: readonly WeekDish[];
  readonly plan: Eaters & { readonly lunchboxes: number };
  /** Dishes on the days before are eaten, and need nothing. 1 is Monday. */
  readonly firstDay?: number;
}

/** What to buy for the week, or for the rest of it. */
export function itemsFor({ recipes, dishes, plan, firstDay = 1 }: Dinners): { readonly items: readonly ShoppingItem[]; readonly lunchboxesWithoutDish: number } {
  const { inDish, withoutDish } = lunchboxesIn(plan.lunchboxes, dishes);
  const left = dishes.filter(({ day }) => (day ?? firstDay) >= firstDay);
  const chosen = recipes.filter(({ id }) => left.some((dish) => dish.id === id));
  const rows = chosen.flatMap((recipe) => forPortions(recipe, portionsFor(plan, inDish.get(recipe.id))).filter((row) => row.status === "clear"));
  return { items: shoppingList(rows), lunchboxesWithoutDish: withoutDish };
}
