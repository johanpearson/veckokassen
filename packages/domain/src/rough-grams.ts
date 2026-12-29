import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import type { NutritionWare } from "./read-wares.ts";
import { roughPrice } from "./rough-prices.ts";
import { usualGrams } from "./usual-weights.ts";

interface Ware extends Pick<NutritionWare, "grams"> {
  readonly name: string;
}

/** What an amount of the ware weighs, near enough. Not a number when it could be anything. */
export function roughGrams(quantity: Quantity, { name, grams }: Ware): number {
  const { amount, unit } = inBaseUnit(quantity);
  const own = unit === "g" ? 1 : grams.get(unit);
  return own ? amount * own : (inPackages({ amount, unit }, name) ?? Number.NaN);
}

/** With the weights in the price lists. A can or a bag of something that is sold by the weight is one of our packages. */
function inPackages({ amount, unit }: Quantity, name: string): number | undefined {
  const packsPer = roughPrice(name)?.packsPer;
  const perGram = packsPer?.get("g") ?? packsPer?.get("ml");
  const packs = packsPer?.get(unit);
  if (packs && perGram) return (amount * packs) / perGram;
  return usualGrams({ amount, unit }) ?? (perGram && amount / perGram);
}
