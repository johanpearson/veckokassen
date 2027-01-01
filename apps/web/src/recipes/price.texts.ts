import { canBeSuggested, recipeCost, type StoreCost, type StoreWithPrices } from "@veckokassen/domain";
import type { SavedRecipe } from "./saved-recipes";

/** "ca 118 kr". For our own estimates, and sums with them. */
export const priceText = (kronor: number) => `ca ${kronorText(kronor)}`;
/** The number and the unit stay on the same row. */
export const kronorText = (kronor: number) => `${kronor.toLocaleString("sv-SE", { maximumFractionDigits: 0 })}\u00a0kr`;
/** With "ca" when some of the prices in it are our own estimates. */
export const sumText = ({ toBuy, estimated }: Pick<StoreCost, "toBuy" | "estimated">) => (estimated > 0 ? priceText(toBuy) : kronorText(toBuy));

/** "ca 30 kr/portion". For what one portion uses, so that recipes can be compared whatever they are for, at the store's prices when they are known. Says how many wares that are not in it. Empty when nothing costs anything. */
export function recipePriceText(recipe: Pick<SavedRecipe, "servings" | "ingredients">, portions: number, store?: StoreWithPrices): string {
  // An unsure row could be anything, so the price could be too.
  if (!canBeSuggested(recipe.ingredients)) return "";
  const { used, withoutPrice } = recipeCost(recipe, portions, store);
  const missing = `${withoutPrice} ${withoutPrice === 1 ? "vara" : "varor"} utan pris`;
  return [used > 0 && `${priceText(used / portions)}/portion`, withoutPrice > 0 && missing].filter(Boolean).join(" och ");
}
