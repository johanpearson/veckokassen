import { canBeSuggested, costOf, forPortions, shoppingList } from "@veckokassen/domain";
import type { SavedRecipe } from "./saved-recipes";

/** "ca 118 kr". Every price in the app is an estimate. */
export const priceText = (kronor: number) => `ca ${kronorText(kronor)}`;
export const kronorText = (kronor: number) => `${kronor.toLocaleString("sv-SE", { maximumFractionDigits: 0 })} kr`;

/** For what the recipe uses. Empty when nothing in it has a known price. */
export function recipePriceText(recipe: Pick<SavedRecipe, "servings" | "ingredients">, portions: number): string {
  // An unsure row could be anything, so the price could be too.
  if (!canBeSuggested(recipe.ingredients)) return "";
  const items = shoppingList(forPortions(recipe, portions).filter((row) => row.status === "clear"));
  // Without an amount it is a pinch of salt or the like, which costs next to nothing.
  const { used, withoutPrice } = costOf(items.filter(({ quantities }) => quantities.length > 0));
  if (used === 0) return "";
  const rest = withoutPrice > 0 ? ` och ${withoutPrice} ${withoutPrice === 1 ? "vara" : "varor"} utan pris` : "";
  return `${priceText(used)}${rest}`;
}
