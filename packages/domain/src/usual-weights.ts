import type { Quantity } from "./added-quantities.ts";
import type { Unit } from "./ingredient-words.ts";

/** For a ware that nobody has given a weight for. Near enough to tell a cheap recipe from a dear one, but never for an amount on the list. */
const grams: Partial<Record<Unit, number>> = { g: 1, ml: 0.8, st: 100, bit: 125, skiva: 15, klyfta: 5, cm: 5, näve: 30, kvist: 2, stjälk: 40, nypa: 1 };

/** Of an amount after inBaseUnit. undefined for a can, a pot or the like, which can be of any size. */
export function usualGrams({ amount, unit }: Quantity): number | undefined {
  const each = grams[unit];
  return each === undefined ? undefined : amount * each;
}
