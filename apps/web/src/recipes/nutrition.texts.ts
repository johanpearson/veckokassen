import { type Nutrients, nutritionLimits, nutritionOf, type NutritionTrait, type RecipeNutrition } from "@veckokassen/domain";
import type { SavedRecipe } from "./saved-recipes";

/** "2 tsk torkad oregano och 2 msk kalvfond" */
const list = new Intl.ListFormat("sv-SE");
/** A recipe can have the same row twice, for the sauce and for the meat. */
const listOnce = (rows: readonly string[]) => list.format(rows.filter((row, index) => rows.findIndex((other) => other.toLowerCase() === row.toLowerCase()) === index));
/** The number and the unit stay on the same line. */
const whole = (value: number, unit: string) => `${value.toLocaleString("sv-SE", { maximumFractionDigits: 0 })}\u00a0${unit}`;
type Unit = "kcal" | "g";
const down = (kcal: number) => Math.floor(kcal / 50) * 50;
/** "minst 450 kcal", without a row that could be anything. The grams are only "20 g", since four with "minst" do not fit in a row, and the text below says that they can be higher. */
const atLeast = (least: number, unit: Unit) => (unit === "kcal" ? `minst ${whole(down(least) || Math.floor(least), unit)}` : whole(Math.floor(least), unit));
/** "450–600 kcal". The kcal of a span go out to the nearest 50, since it is not more exact than that. */
function between([least, most]: readonly [least: number, most?: number | undefined], unit: Unit) {
  if (most === undefined) return atLeast(least, unit);
  const [low, high] = unit === "kcal" && least !== most ? [down(least), Math.ceil(most / 50) * 50] : [Math.round(least), Math.round(most)];
  return low === high ? whole(high, unit) : `${low.toLocaleString("sv-SE")}–${whole(high, unit)}`;
}

/** Both are the same when every row is certain. There is no most when a row could be anything. */
export function endsOf(nutrition: Exclude<RecipeNutrition, { readonly kind: "unknown" }>): readonly [least: Nutrients, most?: Nutrients] {
  if (nutrition.kind === "atLeast") return [nutrition.least];
  return nutrition.kind === "span" ? [nutrition.least, nutrition.most] : [nutrition.perPortion, nutrition.perPortion];
}

const traits: Readonly<Record<NutritionTrait, { readonly name: string; readonly limit: string }>> = {
  kalorisnål: { name: "Kalorisnålt", limit: `Högst ${nutritionLimits.kalorisnål}\u00a0kcal per portion.` },
  proteinrik: { name: "Proteinrikt", limit: `Minst ${nutritionLimits.proteinrik} procent av energin från protein.` },
  fiberrik: { name: "Fiberrikt", limit: `Minst ${nutritionLimits.fiberrik.toLocaleString("sv-SE")} g fiber per 100\u00a0kcal.` },
};

export const nutritionTexts = {
  title: "Näring per portion",
  /** "620 kcal/portion", "550–700 kcal/portion" or "minst 450 kcal/portion". Empty when it is not known. */
  perPortion: (recipe: Pick<SavedRecipe, "servings" | "ingredients">) => {
    const nutrition = nutritionOf(recipe);
    if (nutrition.kind === "unknown") return "";
    const [least, most] = endsOf(nutrition);
    return `${between([least.kcal, most?.kcal], "kcal")}/portion`;
  },
  values: ([least, most]: ReturnType<typeof endsOf>) =>
    [
      ["Energi", between([least.kcal, most?.kcal], "kcal")],
      ["Protein", between([least.protein, most?.protein], "g")],
      ["Fett", between([least.fat, most?.fat], "g")],
      ["Kolhydrater", between([least.carbohydrates, most?.carbohydrates], "g")],
      ["Fiber", between([least.fiber, most?.fiber], "g")],
    ] as const,
  filter: "Filtrera på näring",
  traits,
  limits: (chosen: readonly NutritionTrait[]) => chosen.map((trait) => traits[trait].limit).join(" "),
  missing: (count: number) => `${count} recept visas inte, eftersom appen inte är säker på näringen.`,
  counted: "Appen har räknat ut värdena från ingredienserna. De är ungefärliga.",
  span: "Värdena är ett spann, eftersom någon mängd eller vara är uppskattad.",
  without: (rows: readonly string[]) => `Räknat utan ${listOnce(rows)}, som appen är osäker på. Värdena kan vara högre.`,
  howCounted: "Så är det räknat",
  similar: (rows: readonly { readonly row: string; readonly to: string }[]) => `Räknat som liknande vara: ${listOnce(rows.map(({ row, to }) => `${row} (${to})`))}.`,
  leftOut: (rows: readonly string[]) => `Inte medräknat: ${listOnce(rows)}.`,
  unknown: (rows: readonly string[]) => `Näringen går inte att räkna ut. Appen är osäker på: ${listOnce(rows)}.`,
  source: "Näringsvärden från Livsmedelsverket",
  license: "Licens CC BY 4.0",
};
