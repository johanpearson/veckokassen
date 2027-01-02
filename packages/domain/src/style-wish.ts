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

/** One of them is enough. Nothing is both quick and slow. */
export const hasWishedStyle = (recipe: Styled, wishes: StyleWishes) =>
  cookingStyles.some((style) => wishes[style] && (style === "snabb" ? isQuick(recipe) : recipe.tags.includes(style))) || hasWishedTrait(recipe, wishes);

/** Reads every row of the recipe, but only when there is such a wish. Without counted nutrition nobody knows, so then it is false. */
function hasWishedTrait(recipe: RecipeToBuy, wishes: StyleWishes): boolean {
  const wished = nutritionTraits.filter((trait) => wishes[trait]);
  if (wished.length === 0) return false;
  const nutrition = nutritionOf(recipe);
  return wished.some((trait) => hasTraitsForCertain(nutrition, [trait]));
}

/** Reads each recipe only once, since the planner compares very many weeks. */
export function wishedIn<T extends Styled>(recipes: readonly T[], wishes: StyleWishes): (recipe: T) => boolean {
  const wished = new Set(recipes.filter((recipe) => hasWishedStyle(recipe, wishes)));
  return (recipe) => wished.has(recipe);
}
