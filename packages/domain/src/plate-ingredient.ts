import type { Unit } from "./ingredient-words.ts";
import type { PlateIngredient } from "./plate-foods.ts";

/** An ingredient as a recipe has it. null when there is no amount. */
export interface PlateRow {
  readonly item: string;
  readonly amount: number | null;
  readonly unit: Unit | null;
}

const gramsPerUnit: Readonly<Record<Unit, number>> = {
  krm: 1, tsk: 5, msk: 15, ml: 1, cl: 10, dl: 100, l: 1000, g: 1, hg: 100, kg: 1000,
  st: 100, burk: 400, förpackning: 400, klyfta: 5, kruka: 20, knippe: 20, näve: 20,
  skiva: 30, kvist: 2, stjälk: 40, bit: 100, cm: 10, nypa: 1,
};

/** Rough guesses, only good for choosing what to draw on the plate. Never use them for shopping, prices or nutrition. */
export function plateIngredient({ item, amount, unit }: PlateRow): PlateIngredient {
  const [name = item] = item.split(" eller ");
  const perUnit = unit === "st" ? gramsPerPiece(name) : gramsPerUnit[unit ?? "g"];
  return { name, grams: (amount ?? 0) * perUnit };
}

function gramsPerPiece(name: string): number {
  if (/(?:lagerblad|nejlik(?:a|or)|korn|kärnor|kapslar|anis|kanelst(?:ång|änger))$/iu.test(name)) return 1;
  return /ägg$/iu.test(name) ? 60 : gramsPerUnit.st;
}
