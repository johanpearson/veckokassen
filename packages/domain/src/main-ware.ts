import type { AmountRow } from "./recipe-cost.ts";
import { type Food, foodFor } from "./plate-foods.ts";
import { plateIngredient } from "./plate-ingredient.ts";

interface WithRows {
  readonly ingredients: readonly AmountRow[];
}

/** More dinners than this with the same main ware makes the week monotonous. */
const mostOfSame = 2;

/** Eggs are mostly a part of something else, and a bun is not what the burger is about. */
const partOfOther = new Set(["egg", "burger"]);

/** What is eaten with it, or strewn on top. */
const isBeside = ({ form, role }: Food) => form === "potato" || role === "bed" || role === "mound" || role === "garnish";

/** The foods in a recipe that it could be named after. Chicken is the same whichever part it is. */
const foodsIn = ({ ingredients }: WithRows) =>
  ingredients.flatMap((row) => {
    const ware = row.status === "clear" ? plateIngredient(row) : { name: "", grams: 0 };
    const food = foodFor(ware);
    if (!food || isBeside(food)) return [];
    const name: string = /kyckling/iu.test(ware.name) ? "chicken" : food.form;
    return [{ name, grams: ware.grams, isProtein: food.role === "protein" && !partOfOther.has(name) }];
  });

/** What the dish is made of: the most meat, fish or the like by weight, or without that the most of anything else. undefined when nobody knows. */
function mainWare(recipe: WithRows): string | undefined {
  const foods = foodsIn(recipe);
  const proteins = foods.filter(({ isProtein }) => isProtein);
  const grams = new Map<string, number>();
  for (const food of proteins.length > 0 ? proteins : foods) grams.set(food.name, (grams.get(food.name) ?? 0) + food.grams);
  const [heaviest] = [...grams].sort(([, a], [, b]) => b - a)[0] ?? [];
  return heaviest === "unknown" ? undefined : heaviest;
}

/** Reads the rows of a recipe only once, since the planner compares very many weeks. */
const known = new WeakMap<WithRows, string | undefined>();
export function mainWareOf(recipe: WithRows): string | undefined {
  if (!known.has(recipe)) known.set(recipe, mainWare(recipe));
  return known.get(recipe);
}

export const beyondMost = (count: number) => Math.max(0, count - mostOfSame);

/** How many of the dinners are one more than there should be with the same main ware. */
export function tooManyOfSame(week: readonly WithRows[]): number {
  const wares = week.map(mainWareOf);
  return wares.filter((ware, index) => ware !== undefined && wares.slice(0, index).filter((each) => each === ware).length >= mostOfSame).length;
}
