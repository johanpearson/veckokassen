import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import { foodTable } from "./foods.ts";
import { headingsIn } from "./headings.ts";
import type { Unit } from "./ingredient-words.ts";
import { isLeftOutWare, wareTable } from "./nutrition-wares.ts";
import { estimatedPrices } from "./prices.ts";
import { type Nutrients, type NutritionWare, readWares } from "./read-wares.ts";
import type { AmountRow, RecipeToBuy } from "./recipe-cost.ts";
import { type Eaten, roughlyBeside, roughlyEaten } from "./rough-nutrition.ts";
import { hasNoWasteLeft, isSameWare, withoutBones } from "./same-ware.ts";
import { isTapWater, productOf } from "./shopping-list.ts";

interface Counting {
  /** The rows with an amount that are not in the sum, as they were written. */
  readonly leftOut: readonly string[];
  /** The rows that are in the sum as another ware. */
  readonly similar: readonly { readonly row: string; readonly to: string }[];
}

export type RecipeNutrition =
  | ({ readonly kind: "known"; readonly perPortion: Nutrients } & Counting)
  /** Some rows are only near enough, so it is at least and at most this. */
  | ({ readonly kind: "span"; readonly least: Nutrients; readonly most: Nutrients } & Counting)
  /** The rows that stop the counting, as they were written. */
  | { readonly kind: "unknown"; readonly rows: readonly string[] };

type Clear = Extract<AmountRow, { readonly status: "clear" }>;
/** When it is certain, at least and at most are the same. */
type Counted = Eaten | "leftOut" | "nothing" | "unknown";

const nutritionWares = readWares({ wares: wareTable, foods: foodTable });

/** A span that is wider than both of these says too little to be shown. The first is times the least, and the second is in kcal, since a light soup with bread beside it is still light. */
const [widest, widestKcal] = [1.8, 150];

/** What one of the recipe's own portions holds. A span when a row is only near enough, and not known at all when one could be anything, since the sum would be too low. */
export function nutritionOf({ servings, ingredients }: RecipeToBuy, wares = nutritionWares): RecipeNutrition {
  const areHeadings = headingsIn(ingredients.map(({ original }) => original));
  const rows = ingredients
    .filter(({ status }, index) => status !== "skipped" || !areHeadings[index])
    .map((row) => ({ original: row.original, counted: countedIn(row, { wares, servings }) }));
  const written = (kind: Counted) => rows.filter(({ counted }) => counted === kind).map(({ original }) => original);
  const unknown = written("unknown");
  if (unknown.length > 0) return { kind: "unknown", rows: unknown };
  const eaten = rows.flatMap(({ original, counted }) => (typeof counted === "string" ? [] : { ...counted, original }));
  const similar = eaten.flatMap(({ original, similarTo }) => (similarTo ? { row: original, to: similarTo } : []));
  return summed(eaten, { servings, counting: { leftOut: written("leftOut"), similar } });
}

type EatenRow = Eaten & { readonly original: string };

function summed(eaten: readonly EatenRow[], { servings, counting }: { readonly servings: number; readonly counting: Counting }): RecipeNutrition {
  const [least, most] = [sumOf(eaten, { end: 0, servings }), sumOf(eaten, { end: 1, servings })];
  const rough = eaten.filter(({ grams: [low, high] }) => low !== high);
  if (rough.length === 0) return { kind: "known", perPortion: least, ...counting };
  const isWide = most.kcal > least.kcal * widest && most.kcal - least.kcal > widestKcal;
  return isWide ? { kind: "unknown", rows: rough.map(({ original }) => original) } : { kind: "span", least, most, ...counting };
}

function sumOf(eaten: readonly Eaten[], { end, servings }: { readonly end: 0 | 1; readonly servings: number }): Nutrients {
  const perPortion = (of: keyof Nutrients) => eaten.reduce((sum, { grams, perGram }) => sum + grams[end] * perGram[of], 0) / servings;
  return { kcal: perPortion("kcal"), protein: perPortion("protein"), fat: perPortion("fat"), carbohydrates: perPortion("carbohydrates"), fiber: perPortion("fiber") };
}

const countedIn = (row: AmountRow, counter: Counter): Counted => (row.status === "clear" ? clearIn(row, counter) : roughlyBeside({ original: row.original, servings: counter.servings }));

interface Counter {
  readonly wares: ReadonlyMap<string, NutritionWare>;
  readonly servings: number;
}

function clearIn(row: Clear, { wares, servings }: Counter): Counted {
  const written = row.item.trim().toLowerCase().replace(/\s+/gu, " ");
  const names = written.split(" och ").filter((name) => !isTapWater(name) && name !== "grillspett");
  if (names.length === 0) return "nothing";
  const isLeftOut = names.every(isLeftOutWare);
  const { amount, unit } = row;
  const { original } = row;
  const roughly = (quantity?: Quantity) => roughlyEaten({ name: written, original, quantity, servings });
  if (!amount || !unit) return isLeftOut ? "nothing" : roughly();
  // An egg yolk is on the list as an egg, but does not hold the same.
  const name = wares.has(written) ? written : productOf(withoutBones(written), unit).name;
  return eaten(wares.get(name), { name, original, quantity: { amount, unit } }) ?? (isLeftOut ? "leftOut" : roughly({ amount, unit }));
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
  return Number.isNaN(grams) ? undefined : { grams: [grams, grams], perGram: ware.perGram, similarTo: ware.similarTo };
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
