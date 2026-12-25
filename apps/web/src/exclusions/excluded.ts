import { type Exclusion, exclusionOf, type Exclusions } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";

export interface ExcludedRecipe {
  readonly recipe: SavedRecipe;
  readonly exclusion: Exclusion;
}

export const excludedAmong = (recipes: readonly SavedRecipe[], exclusions: Exclusions): readonly ExcludedRecipe[] =>
  recipes.flatMap((recipe) => {
    const exclusion = exclusionOf(recipe.ingredients, exclusions);
    return exclusion ? [{ recipe, exclusion }] : [];
  });
