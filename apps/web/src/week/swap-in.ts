import type { AnyRecipe, SavedRecipe } from "../recipes/saved-recipes";
import { replacementIn, type Suggestion } from "./suggestion-for";
import { saveSwappedOut, swappedOut } from "./swapped-out";
import type { Week } from "./use-week";

export interface LatestSwap {
  readonly from: SavedRecipe;
  readonly to: SavedRecipe;
}

/** "none" when there is nothing to change to, and "busy" when the week cannot be changed now. */
type NoSwap = "none" | "busy";

export interface Swapping {
  readonly isReady: boolean;
  readonly latest: LatestSwap | undefined;
  readonly swap: (recipe: SavedRecipe) => "swapped" | NoSwap;
}

interface Asked {
  readonly suggestion: Suggestion | undefined;
  readonly week: Week;
  readonly recipes: readonly AnyRecipe[];
  readonly seed: number;
  readonly from: SavedRecipe;
  /** The change of the week was not saved. */
  readonly onFailure: (swap: LatestSwap) => void;
}

export const withSwap = (ids: readonly string[], { from, to }: LatestSwap) => ids.map((id) => (id === from.id ? to.id : id));

/** Finds another recipe, and puts it in the week if the first one was there. */
export function swapIn({ suggestion, week, recipes, seed, from, onFailure }: Asked): LatestSwap | NoSwap {
  if (!week.recipeIds || !suggestion) return "busy";
  const id = replacementIn({ week, recipes, seed, swappedOut: swappedOut(week), recipeId: from.id, suggestedIds: suggestion.recipeIds });
  const to = recipes.find((recipe) => recipe.id === id);
  if (!to) return "none";
  const latest = { from, to };
  const undo = () => {
    saveSwappedOut({ week, recipe: from, isSwappedOut: false });
    onFailure(latest);
  };
  if (week.recipeIds.includes(from.id) && !week.replaceWith(withSwap(week.recipeIds, latest), undo)) return "busy";
  saveSwappedOut({ week, recipe: from, isSwappedOut: true });
  return latest;
}
