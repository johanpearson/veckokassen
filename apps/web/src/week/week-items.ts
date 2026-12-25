import { type Eaters, forPortions, type LunchboxDish, lunchboxesIn, portionsFor, type ShoppingItem, shoppingList } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";

interface Dinners {
  readonly recipes: readonly SavedRecipe[];
  /** The week's recipes. */
  readonly dishes: readonly LunchboxDish[];
  readonly plan: Eaters & { readonly lunchboxes: number };
}

/** What to buy for the week. */
export function itemsFor({ recipes, dishes, plan }: Dinners): { readonly items: readonly ShoppingItem[]; readonly lunchboxesWithoutDish: number } {
  const { inDish, withoutDish } = lunchboxesIn(plan.lunchboxes, dishes);
  const chosen = recipes.filter(({ id }) => dishes.some((dish) => dish.id === id));
  const rows = chosen.flatMap((recipe) => forPortions(recipe, portionsFor(plan, inDish.get(recipe.id))).filter((row) => row.status === "clear"));
  return { items: shoppingList(rows), lunchboxesWithoutDish: withoutDish };
}
