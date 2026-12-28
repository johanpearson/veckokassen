import { type Nutrients, nutritionLimits, nutritionOf, type NutritionTrait } from "@veckokassen/domain";
import type { SavedRecipe } from "./saved-recipes";

/** "2 tsk torkad oregano och 2 msk kalvfond" */
const list = new Intl.ListFormat("sv-SE");
/** The number and the unit stay on the same line. */
const whole = (value: number, unit: string) => `${value.toLocaleString("sv-SE", { maximumFractionDigits: 0 })}\u00a0${unit}`;

const traits: Readonly<Record<NutritionTrait, { readonly name: string; readonly limit: string }>> = {
  kalorisnål: { name: "Kalorisnålt", limit: `Högst ${nutritionLimits.kalorisnål} kcal per portion.` },
  proteinrik: { name: "Proteinrikt", limit: `Minst ${nutritionLimits.proteinrik} procent av energin från protein.` },
  fiberrik: { name: "Fiberrikt", limit: `Minst ${nutritionLimits.fiberrik.toLocaleString("sv-SE")} g fiber per 100 kcal.` },
};

export const nutritionTexts = {
  title: "Näring per portion",
  /** "620 kcal/portion". Empty when it is not known. */
  perPortion: (recipe: Pick<SavedRecipe, "servings" | "ingredients">) => {
    const nutrition = nutritionOf(recipe);
    return nutrition.kind === "known" ? `${whole(nutrition.perPortion.kcal, "kcal")}/portion` : "";
  },
  values: ({ kcal, protein, fat, carbohydrates, fiber }: Nutrients) =>
    [
      ["Energi", whole(kcal, "kcal")],
      ["Protein", whole(protein, "g")],
      ["Fett", whole(fat, "g")],
      ["Kolhydrater", whole(carbohydrates, "g")],
      ["Fiber", whole(fiber, "g")],
    ] as const,
  filter: "Filtrera på näring",
  traits,
  limits: (chosen: readonly NutritionTrait[]) => chosen.map((trait) => traits[trait].limit).join(" "),
  missing: (count: number) => `${count} recept saknar uträknad näring och visas inte.`,
  counted: "Appen har räknat ut värdena från ingredienserna. De är ungefärliga.",
  similar: (rows: readonly { readonly row: string; readonly to: string }[]) => `Räknat som liknande vara: ${list.format(rows.map(({ row, to }) => `${row} (${to})`))}.`,
  leftOut: (rows: readonly string[]) => `Inte medräknat: ${list.format(rows)}.`,
  unknown: (rows: readonly string[]) => `Näringen går inte att räkna ut. Appen är osäker på: ${list.format(rows)}.`,
  source: "Näringsvärden från Livsmedelsverket",
  license: "Licens CC BY 4.0",
};
