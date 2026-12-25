import type { TagRow } from "./food-types.ts";
import { forPortions } from "./for-portions.ts";
import { type Cost, costOf } from "./purchase.ts";
import { type ShoppingItem, shoppingList, type ShoppingRow } from "./shopping-list.ts";

/** An ingredient row as the database has it, with its amount. */
export type AmountRow = Exclude<TagRow, { readonly status: "clear" }> | (Extract<TagRow, { readonly status: "clear" }> & ShoppingRow);

export interface RecipeToBuy {
  readonly servings: number;
  /** With amounts for all the servings. */
  readonly ingredients: readonly AmountRow[];
}

/** What to buy for one recipe. */
export const itemsIn = (recipe: RecipeToBuy, portions: number): readonly ShoppingItem[] => shoppingList(forPortions(recipe, portions).filter((row) => row.status === "clear"));

/** What one recipe costs. A ware without an amount is a pinch of salt or the like, which costs next to nothing, so its price is not missed. */
export const recipeCost = (recipe: RecipeToBuy, portions: number): Cost => costOf(itemsIn(recipe, portions).filter(({ quantities }) => quantities.length > 0));
