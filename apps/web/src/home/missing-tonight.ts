import { type ShoppingItem, shoppingList } from "@veckokassen/domain";
import type { ListRow } from "../shopping/list-rows";
import { clearRows } from "../week/week-items";
import type { HomeDish } from "./home-dishes";

interface Tonight {
  /** For the whole week. */
  readonly items: readonly ShoppingItem[];
  readonly dishes: readonly HomeDish[];
  readonly tonight: HomeDish;
  /** On the list and not in the basket. */
  readonly left: readonly ListRow[];
}

/** How many of the dish's wares that are left to buy. undefined when we can't know, since the dish has a row that nobody has solved, or the list is from before the dish. */
export function missingTonight({ items, dishes, tonight, left }: Tonight): number | undefined {
  // The list does not know which recipe a ware is for, but the same function gives the same names.
  const names = new Set(shoppingList(clearRows(tonight), dishes.flatMap(clearRows)).map(({ name }) => name));
  const isUnsure = tonight.ingredients.some(({ status }) => status === "unsure");
  const isOnList = [...names].every((name) => items.some((item) => item.name === name));
  return isUnsure || !isOnList ? undefined : left.filter(({ recipe }) => recipe && names.has(recipe.name)).length;
}
