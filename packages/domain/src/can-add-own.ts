import { inBaseUnit } from "./added-quantities.ts";
import type { OwnWare } from "./own-ware.ts";
import { estimatedPrices } from "./prices.ts";
import type { ShoppingItem } from "./shopping-list.ts";

/** Otherwise nobody can tell from the sum that the household wants more than the recipes need, or the whole ware would lose its price. */
export function canAddOwn({ name, quantities }: ShoppingItem, { quantity }: OwnWare): boolean {
  if (quantities.length === 0) return true;
  if (!quantity) return false;
  const { unit } = inBaseUnit(quantity);
  return quantities.some((each) => inBaseUnit(each).unit === unit) || estimatedPrices.get(name)?.packsPer.has(unit) === true;
}
