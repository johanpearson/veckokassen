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
  /** The id of the only dish to buy for, with its share of the lunch boxes. */
  readonly only?: string | undefined;
}

/** The rows that end up on the list. */
export const clearRows = ({ ingredients }: Pick<SavedRecipe, "ingredients">) => ingredients.filter((row) => row.status === "clear");

/** What to buy for the week, or for the rest of it. */
export function itemsFor({ recipes, dishes, plan, firstDay = 1, only }: Dinners): { readonly items: readonly ShoppingItem[]; readonly lunchboxesWithoutDish: number } {
  const { inDish, withoutDish } = lunchboxesIn(plan.lunchboxes, dishes);
  const rowsOf = (some: readonly WeekDish[]) =>
    recipes.filter(({ id }) => some.some((dish) => dish.id === id)).flatMap((recipe) => forPortions({ ...recipe, ingredients: clearRows(recipe) }, portionsFor(plan, inDish.get(recipe.id))));
  const left = dishes.filter(({ id, day }) => (day ?? firstDay) >= firstDay && (!only || id === only));
  return { items: shoppingList(rowsOf(left), rowsOf(dishes)), lunchboxesWithoutDish: withoutDish };
}
