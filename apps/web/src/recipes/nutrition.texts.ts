import { type Nutrients, nutritionLimits, nutritionOf, type NutritionTrait, type RecipeNutrition } from "@veckokassen/domain";
import type { SavedRecipe } from "./saved-recipes";

/** "2 tsk torkad oregano och 2 msk kalvfond" */
const list = new Intl.ListFormat("sv-SE");
/** The number and the unit stay on the same line. */
const whole = (value: number, unit: string) => `${value.toLocaleString("sv-SE", { maximumFractionDigits: 0 })}\u00a0${unit}`;
/** "450–600 kcal". The kcal of a span go out to the nearest 50, since it is not more exact than that. */
function between([least, most]: readonly [least: number, most: number], unit: "kcal" | "g") {
  const [low, high] = unit === "kcal" && least !== most ? [Math.floor(least / 50) * 50, Math.ceil(most / 50) * 50] : [Math.round(least), Math.round(most)];
  return low === high ? whole(high, unit) : `${low.toLocaleString("sv-SE")}–${whole(high, unit)}`;
}

/** Both are the same when every row is certain. */
export const endsOf = (nutrition: Exclude<RecipeNutrition, { readonly kind: "unknown" }>): readonly [least: Nutrients, most: Nutrients] =>
  nutrition.kind === "span" ? [nutrition.least, nutrition.most] : [nutrition.perPortion, nutrition.perPortion];

const traits: Readonly<Record<NutritionTrait, { readonly name: string; readonly limit: string }>> = {
  kalorisnål: { name: "Kalorisnålt", limit: `Högst ${nutritionLimits.kalorisnål} kcal per portion.` },
  proteinrik: { name: "Proteinrikt", limit: `Minst ${nutritionLimits.proteinrik} procent av energin från protein.` },
  fiberrik: { name: "Fiberrikt", limit: `Minst ${nutritionLimits.fiberrik.toLocaleString("sv-SE")} g fiber per 100 kcal.` },
};

export const nutritionTexts = {
  title: "Näring per portion",
  /** "620 kcal/portion", or "550–700 kcal/portion". Empty when it is not known. */
  perPortion: (recipe: Pick<SavedRecipe, "servings" | "ingredients">) => {
    const nutrition = nutritionOf(recipe);
    if (nutrition.kind === "unknown") return "";
    const [least, most] = endsOf(nutrition);
    return `${between([least.kcal, most.kcal], "kcal")}/portion`;
  },
  values: ([least, most]: ReturnType<typeof endsOf>) =>
    [
      ["Energi", between([least.kcal, most.kcal], "kcal")],
      ["Protein", between([least.protein, most.protein], "g")],
      ["Fett", between([least.fat, most.fat], "g")],
      ["Kolhydrater", between([least.carbohydrates, most.carbohydrates], "g")],
      ["Fiber", between([least.fiber, most.fiber], "g")],
    ] as const,
  filter: "Filtrera på näring",
  traits,
  limits: (chosen: readonly NutritionTrait[]) => chosen.map((trait) => traits[trait].limit).join(" "),
  missing: (count: number) => `${count} recept saknar uträknad näring och visas inte.`,
  counted: "Appen har räknat ut värdena från ingredienserna. De är ungefärliga.",
  span: "Värdena är ett spann, eftersom någon mängd eller vara är uppskattad.",
  similar: (rows: readonly { readonly row: string; readonly to: string }[]) => `Räknat som liknande vara: ${list.format(rows.map(({ row, to }) => `${row} (${to})`))}.`,
  leftOut: (rows: readonly string[]) => `Inte medräknat: ${list.format(rows)}.`,
  unknown: (rows: readonly string[]) => `Näringen går inte att räkna ut. Appen är osäker på: ${list.format(rows)}.`,
  source: "Näringsvärden från Livsmedelsverket",
  license: "Licens CC BY 4.0",
};
