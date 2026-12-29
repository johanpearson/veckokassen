import type { RecipeNutrition } from "./nutrition.ts";
import type { Nutrients } from "./read-wares.ts";

/** In the order they are shown. */
export const nutritionTraits = ["kalorisnål", "proteinrik", "fiberrik"] as const;
export type NutritionTrait = (typeof nutritionTraits)[number];

/** Per portion: at most this many kcal, at least this many percent of the energy from protein, at least this many grams of fiber per 100 kcal. */
export const nutritionLimits = { kalorisnål: 500, proteinrik: 20, fiberrik: 1.5 } as const satisfies Readonly<Record<NutritionTrait, number>>;

const meets: Readonly<Record<NutritionTrait, (perPortion: Nutrients) => boolean>> = {
  /** In whole kcal, as it is shown. */
  kalorisnål: ({ kcal }) => Math.round(kcal) <= nutritionLimits.kalorisnål,
  /** A gram of protein is 4 kcal. */
  proteinrik: ({ protein, kcal }) => protein * 4 * 100 >= kcal * nutritionLimits.proteinrik,
  fiberrik: ({ fiber, kcal }) => fiber * 100 >= kcal * nutritionLimits.fiberrik,
};

/** All of them. Without any energy, as salt and water, none is true. */
export const hasTraits = (perPortion: Nutrients, traits: readonly NutritionTrait[]) => traits.every((trait) => perPortion.kcal > 0 && meets[trait](perPortion));

/** Whether a portion has all of the traits for certain, so that a span must have them at both ends. Never when a row could be anything. */
export function hasTraitsForCertain(nutrition: RecipeNutrition, traits: readonly NutritionTrait[]): boolean {
  if (nutrition.kind === "unknown" || nutrition.kind === "atLeast") return false;
  return nutrition.kind === "known" ? hasTraits(nutrition.perPortion, traits) : hasTraits(nutrition.least, traits) && hasTraits(nutrition.most, traits);
}
