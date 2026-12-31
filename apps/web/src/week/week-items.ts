import { type Eaters, forPortions, lunchboxesIn, portionsFor, type ShoppingItem, shoppingList, wareToUseUp, withoutStock } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { WeekDish } from "./week-days";

interface Dinners {
  readonly recipes: readonly SavedRecipe[];
  /** The week's recipes. */
  readonly dishes: readonly WeekDish[];
  /** What is at home comes off, when the household has said how much. */
  readonly plan: Eaters & { readonly lunchboxes: number; readonly useUp?: readonly string[] };
  /** Dishes on the days before are eaten, and need nothing. 1 is Monday. */
  readonly firstDay?: number;
}

/** The rows that end up on the list. */
export const clearRows = ({ ingredients }: Pick<SavedRecipe, "ingredients">) => ingredients.filter((row) => row.status === "clear");

/** What to buy for the week, or for the rest of it. */
export function itemsFor({ recipes, dishes, plan, firstDay = 1 }: Dinners): { readonly items: readonly ShoppingItem[]; readonly lunchboxesWithoutDish: number } {
  const { inDish, withoutDish } = lunchboxesIn(plan.lunchboxes, dishes);
  const rowsOf = (some: readonly WeekDish[]) =>
    recipes.filter(({ id }) => some.some((dish) => dish.id === id)).flatMap((recipe) => forPortions({ ...recipe, ingredients: clearRows(recipe) }, portionsFor(plan, inDish.get(recipe.id))));
  const isLeft = ({ day }: WeekDish) => (day ?? firstDay) >= firstDay;
  const itemsOf = (some: readonly WeekDish[]) => shoppingList(rowsOf(some), rowsOf(dishes));
  // The dishes that are eaten have used some of it.
  const { stock } = withoutStock(itemsOf(dishes.filter((dish) => !isLeft(dish))), (plan.useUp ?? []).map(wareToUseUp));
  return { items: withoutStock(itemsOf(dishes.filter(isLeft)), stock).items, lunchboxesWithoutDish: withoutDish };
}
