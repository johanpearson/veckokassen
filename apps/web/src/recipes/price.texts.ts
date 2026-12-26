import { canBeSuggested, recipeCost } from "@veckokassen/domain";
import type { SavedRecipe } from "./saved-recipes";

/** "ca 118 kr". For our own estimates, and sums with them. */
export const priceText = (kronor: number) => `ca ${kronorText(kronor)}`;
export const kronorText = (kronor: number) => `${kronor.toLocaleString("sv-SE", { maximumFractionDigits: 0 })} kr`;

/** For what the recipe uses. Says how many wares that are not in it. Empty when nothing costs anything. */
export function recipePriceText(recipe: Pick<SavedRecipe, "servings" | "ingredients">, portions: number): string {
  // An unsure row could be anything, so the price could be too.
  if (!canBeSuggested(recipe.ingredients)) return "";
  const { used, withoutPrice } = recipeCost(recipe, portions);
  const missing = `${withoutPrice} ${withoutPrice === 1 ? "vara" : "varor"} utan pris`;
  return [used > 0 && priceText(used), withoutPrice > 0 && missing].filter(Boolean).join(" och ");
}
