import { isQuick } from "./is-quick.ts";
import { nutritionOf } from "./nutrition.ts";
import { hasTraitsForCertain, nutritionTraits } from "./nutrition-traits.ts";
import type { RecipeToBuy } from "./recipe-cost.ts";
import type { RecipeTag, styles } from "./recipe-tags.ts";

/** Quick is counted from the time, and the others are tags. */
const cookingStyles = ["snabb", "enkel", "långkok", "matlåda"] as const satisfies readonly ("snabb" | (typeof styles)[number])[];
/** In the same order as on the screen. The database has the same words, see supabase/tests/tags.test.ts. */
export const wishedStyles = [...cookingStyles, ...nutritionTraits] as const;
export type WishedStyle = (typeof wishedStyles)[number];
export type StyleWishes = Readonly<Record<WishedStyle, boolean>>;
export const noWishes: StyleWishes = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };

interface Styled extends RecipeToBuy {
  readonly minutes: number;
  readonly tags: readonly RecipeTag[];
}

/** How many of the chosen ones a recipe meets. Nothing is both quick and slow. */
export const wishesMet = (recipe: Styled, wishes: StyleWishes): number =>
  cookingStyles.filter((style) => wishes[style] && (style === "snabb" ? isQuick(recipe) : recipe.tags.includes(style))).length + traitsMet(recipe, wishes);

/** Reads every row of the recipe, but only when there is such a wish. Without counted nutrition nobody knows, so then it is none. */
function traitsMet(recipe: RecipeToBuy, wishes: StyleWishes): number {
  const wished = nutritionTraits.filter((trait) => wishes[trait]);
  if (wished.length === 0) return 0;
  const nutrition = nutritionOf(recipe);
  return wished.filter((trait) => hasTraitsForCertain(nutrition, [trait])).length;
}

/** Reads each recipe only once, since the planner compares very many weeks. */
export function wishesMetIn<T extends Styled>(recipes: readonly T[], wishes: StyleWishes): (recipe: T) => number {
  const met = new Map(recipes.map((recipe) => [recipe, wishesMet(recipe, wishes)]));
  return (recipe) => met.get(recipe) ?? 0;
}
