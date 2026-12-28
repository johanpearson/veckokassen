import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import { foodTable } from "./foods.ts";
import { headingsIn } from "./headings.ts";
import type { Unit } from "./ingredient-words.ts";
import { isLeftOutWare, wareTable } from "./nutrition-wares.ts";
import { estimatedPrices } from "./prices.ts";
import { type Nutrients, type NutritionWare, readWares } from "./read-wares.ts";
import type { AmountRow, RecipeToBuy } from "./recipe-cost.ts";
import { hasNoWasteLeft, isSameWare } from "./same-ware.ts";
import { isTapWater, productOf } from "./shopping-list.ts";

export type RecipeNutrition =
  /** leftOut has the rows with an amount that are not in the sum, and similar those that are there as another ware. All as they were written. */
  | { readonly kind: "known"; readonly perPortion: Nutrients; readonly leftOut: readonly string[]; readonly similar: readonly { readonly row: string; readonly to: string }[] }
  /** The rows that stop the counting, as they were written. */
  | { readonly kind: "unknown"; readonly rows: readonly string[] };

type Clear = Extract<AmountRow, { readonly status: "clear" }>;
interface Eaten extends Pick<NutritionWare, "perGram" | "similarTo"> {
  readonly grams: number;
}
type Counted = Eaten | "leftOut" | "nothing" | "unknown";

const nutritionWares = readWares({ wares: wareTable, foods: foodTable });

/** What one of the recipe's own portions holds. Not known at all when a single row is not, since the sum would be too low. */
export function nutritionOf({ servings, ingredients }: RecipeToBuy, wares = nutritionWares): RecipeNutrition {
  const areHeadings = headingsIn(ingredients.map(({ original }) => original));
  const rows = ingredients
    .filter(({ status }, index) => status !== "skipped" || !areHeadings[index])
    .map((row) => ({ original: row.original, counted: row.status === "clear" ? countedIn(row, wares) : ("unknown" as const) }));
  const written = (kind: Counted) => rows.filter(({ counted }) => counted === kind).map(({ original }) => original);
  const unknown = written("unknown");
  if (unknown.length > 0) return { kind: "unknown", rows: unknown };
  const known = rows.flatMap(({ original, counted }) => (typeof counted === "string" ? [] : { ...counted, original }));
  const perPortion = (of: keyof Nutrients) => known.reduce((sum, { grams, perGram }) => sum + grams * perGram[of], 0) / servings;
  return {
    kind: "known",
    perPortion: { kcal: perPortion("kcal"), protein: perPortion("protein"), fat: perPortion("fat"), carbohydrates: perPortion("carbohydrates"), fiber: perPortion("fiber") },
    leftOut: written("leftOut"),
    similar: known.flatMap(({ original, similarTo }) => (similarTo ? { row: original, to: similarTo } : [])),
  };
}

/** "benfri fläskkarré" and "fläskkarré med ben" are fläskkarré, with and without a waste. */
const withoutBones = (name: string) => name.replace(/^benfri(?:a|tt)? | (?:med|utan) ben$/gu, "");

function countedIn(row: Clear, wares: ReadonlyMap<string, NutritionWare>): Counted {
  const written = row.item.trim().toLowerCase().replace(/\s+/gu, " ");
  const names = written.split(" och ").filter((name) => !isTapWater(name) && name !== "grillspett");
  if (names.length === 0) return "nothing";
  const isLeftOut = names.every(isLeftOutWare);
  const { amount, unit } = row;
  if (!amount || !unit) return isLeftOut ? "nothing" : "unknown";
  // An egg yolk is on the list as an egg, but does not hold the same.
  const name = wares.has(written) ? written : productOf(withoutBones(written), unit).name;
  return eaten(wares.get(name), { name, original: row.original, quantity: { amount, unit } }) ?? (isLeftOut ? "leftOut" : "unknown");
}

interface Portion {
  readonly name: string;
  readonly original: string;
  readonly quantity: Quantity;
}

/** undefined when it is not certain what the values are for, or how much it weighs. */
function eaten(ware: NutritionWare | undefined, { name, original, quantity }: Portion): Eaten | undefined {
  // Without the name, since "torkade vita bönor" are just that.
  const note = original.toLowerCase().replace(name, "");
  if (!ware || !isSameWare(ware, { note, quantity })) return undefined;
  const grams = gramsOf(quantity, name, ware) * (hasNoWasteLeft({ note }) ? 1 : ware.edible);
  return Number.isNaN(grams) ? undefined : { grams, perGram: ware.perGram, similarTo: ware.similarTo };
}

/** Not a number when a conversion is missing. The weights in prices.ts are per package: 1 burk kokosmjölk is 400 ml there, and the ware has the grams per ml. */
function gramsOf(quantity: Quantity, name: string, { grams }: NutritionWare): number {
  const { amount, unit } = inBaseUnit(quantity);
  if (unit === "g") return amount;
  const own = grams.get(unit);
  if (own) return amount * own;
  const packsPer = estimatedPrices.get(name)?.packsPer;
  const inPacks = (of: Unit) => packsPer?.get(of) ?? Number.NaN;
  const gramsPerPack = packsPer?.has("g") ? 1 / inPacks("g") : (grams.get("ml") ?? Number.NaN) / inPacks("ml");
  return amount * inPacks(unit) * gramsPerPack;
}
