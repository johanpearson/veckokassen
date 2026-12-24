import { type Unit, unitNames } from "./ingredient-words.ts";

export interface Quantity {
  readonly amount: number;
  readonly unit: Unit;
}

const grams: Partial<Record<Unit, number>> = { g: 1, hg: 100, kg: 1000 };
const milliliters: Partial<Record<Unit, number>> = { ml: 1, krm: 1, tsk: 5, msk: 15, cl: 10, dl: 100, l: 1000 };

/** In grams or milliliters. A can or a piece stays as it is. */
export function inBaseUnit({ amount, unit }: Quantity): Quantity {
  if (grams[unit]) return { amount: amount * grams[unit], unit: "g" };
  if (milliliters[unit]) return { amount: amount * milliliters[unit], unit: "ml" };
  return { amount, unit };
}

/** Adds what can be added for certain: weights, volumes, and the same unit. A can or a piece can be of any size. */
export function addedQuantities(quantities: readonly Quantity[]): readonly Quantity[] {
  const others = unitNames.filter((unit) => !grams[unit] && !milliliters[unit]);
  const sums = [weight(quantities), volume(quantities), ...others.map((unit) => ({ amount: sum(quantities, { [unit]: 1 }), unit }))];
  return sums.filter(({ amount }) => amount > 0).map(({ amount, unit }) => ({ amount: Number(amount.toFixed(2)), unit }));
}

/** Leaves out the units that have no size. */
const sum = (quantities: readonly Quantity[], sizes: Partial<Record<Unit, number>>) =>
  quantities.reduce((total, { amount, unit }) => total + amount * (sizes[unit] ?? 0), 0);

function weight(quantities: readonly Quantity[]): Quantity {
  const total = sum(quantities, grams);
  return total < 1000 ? { amount: total, unit: "g" } : { amount: total / 1000, unit: "kg" };
}

/** In the largest unit that a recipe used, so that spoons stay spoons. */
function volume(quantities: readonly Quantity[]): Quantity {
  const total = sum(quantities, milliliters);
  const sizeOf = (unit: Unit) => milliliters[unit] ?? 0;
  const largest = quantities.map(({ unit }) => unit).reduce<Unit>((max, unit) => (sizeOf(unit) >= sizeOf(max) ? unit : max), "ml");
  const unit = total >= 1000 ? "l" : largest;
  return { amount: total / sizeOf(unit), unit };
}
