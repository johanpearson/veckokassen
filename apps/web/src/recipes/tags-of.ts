import { type RecipeTag, suggestedTags, type UntaggedRecipe } from "@veckokassen/domain";

interface Tagged extends UntaggedRecipe {
  /** null when nobody has chosen. */
  readonly tags: readonly RecipeTag[] | null;
}

/** What somebody has chosen, or else a suggestion. Without a kind of food, that is unsure. */
export const tagsOf = (recipe: Tagged): readonly RecipeTag[] => recipe.tags ?? suggestedTags(recipe);
