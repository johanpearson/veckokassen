import { isQuick } from "./is-quick.ts";
import { nutritionOf } from "./nutrition.ts";
import { hasTraits, nutritionTraits } from "./nutrition-traits.ts";
import type { RecipeToBuy } from "./recipe-cost.ts";
import type { RecipeTag, styles } from "./recipe-tags.ts";

/** Quick is counted from the time, the next three are tags, and the rest come from the nutrition. In the same order as on the screen. The database has the same words, see supabase/tests/tags.test.ts. */
const cookingStyles = ["snabb", "enkel", "långkok", "matlåda"] as const satisfies readonly ("snabb" | (typeof styles)[number])[];
export const wishedStyles = [...cookingStyles, ...nutritionTraits] as const;
export type WishedStyle = (typeof wishedStyles)[number];
export type StyleWishes = Readonly<Record<WishedStyle, boolean>>;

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
  return nutrition.kind === "known" && wished.some((trait) => hasTraits(nutrition.perPortion, [trait]));
}
