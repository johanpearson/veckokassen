import { inBaseUnit } from "./added-quantities.ts";
import { type Unit, unitFor } from "./ingredient-words.ts";

export interface Nutrients {
  readonly kcal: number;
  readonly protein: number;
  readonly fat: number;
  readonly carbohydrates: number;
  readonly fiber: number;
}

export interface NutritionWare {
  readonly perGram: Nutrients;
  /** The part of the weight that is eaten. The rest is peel or bone. */
  readonly edible: number;
  /** How many grams one of each unit is. Only the units that someone has given a value for. */
  readonly grams: ReadonlyMap<Unit, number>;
  readonly mustBePeeled: boolean;
  readonly mustSayBones: boolean;
  /** What the values are for, when it is only a similar ware. */
  readonly similarTo: string | undefined;
}

/** Written as in nutrition-wares.ts and foods.ts. */
interface Tables {
  readonly wares: string;
  readonly foods: string;
}

/** The foods that the wares are. */
export const foodNumbersIn = ({ wares }: Pick<Tables, "wares">): readonly number[] => [...new Set(linesOf(wares).map((cells) => readWare(cells).number))];

/** The wares whose food has been fetched, by name. */
export function readWares(tables: Tables): ReadonlyMap<string, NutritionWare> {
  const foods = new Map(linesOf(tables.foods).map(readFood));
  return new Map(
    linesOf(tables.wares).flatMap((cells) => {
      const { name, number, hasNoWaste, ...facts } = readWare(cells);
      const food = foods.get(number);
      return food ? [[name, { ...facts, perGram: food.perGram, edible: hasNoWaste ? 1 : food.edible }] as const] : [];
    }),
  );
}

const linesOf = (table: string) => table.trim().split("\n").map((line) => line.trim().split(" | "));

const flags = ["utan avfall", "skalade", "säger ben"];

/** Anything it does not understand stops everything, so that a slip is put right before anyone sees it. */
function readWare(cells: readonly string[]) {
  const [name = "", digits, facts, ...others] = cells;
  const number = Number(digits);
  const words = new Set(facts?.split(", "));
  const similarTo = [...words].find((word) => word.startsWith("som "));
  const weights = [...words].filter((word) => !flags.includes(word) && word !== similarTo).map(readWeight);
  if (!number || others.length > 0) throw new Error(`Wrong ware: ${cells.join(" | ")}`);
  return { name, number, grams: new Map(weights), hasNoWaste: words.has("utan avfall"), mustBePeeled: words.has("skalade"), mustSayBones: words.has("säger ben"), similarTo: similarTo?.replace("som ", "") };
}

/** "1 dl = 92 g", "1 st = 17 g" or "1 skiva = 15 g". */
function readWeight(text: string): readonly [Unit, number] {
  const [, word, grams] = /^1 (dl|st|skiva) = (\d+) g$/u.exec(text) ?? [];
  const unit = unitFor(word);
  if (!unit) throw new Error(`Wrong ware, not a weight: ${text}`);
  const base = inBaseUnit({ amount: 1, unit });
  return [base.unit, Number(grams) / base.amount];
}

function readFood(cells: readonly string[]) {
  const [number, , , ...values] = cells;
  const [kcal = Number.NaN, protein = Number.NaN, fat = Number.NaN, carbohydrates = Number.NaN, fiber = Number.NaN, waste = Number.NaN] = values.map((value) => Number(value) / 100);
  if ([kcal, protein, fat, carbohydrates, fiber, waste].some(Number.isNaN)) throw new Error(`Wrong food: ${cells.join(" | ")}`);
  return [Number(number), { perGram: { kcal, protein, fat, carbohydrates, fiber }, edible: 1 - waste }] as const;
}
