import type { AnyRecipe, SavedRecipe } from "../recipes/saved-recipes";
import { replacementIn, type Suggestion } from "./suggestion-for";
import { saveSwappedOut, swappedOut } from "./swapped-out";
import type { Week } from "./use-week";
import { dayOf } from "./week-days";

export interface LatestSwap {
  readonly from: SavedRecipe;
  readonly to: SavedRecipe;
}

/** "none" when there is nothing to change to, and "busy" when the week cannot be changed now. */
type NoSwap = "none" | "busy";

export interface Swapping {
  readonly isReady: boolean;
  readonly latest: LatestSwap | undefined;
  /** Finds the other recipe itself when it is not given. */
  readonly swap: (recipe: SavedRecipe, to?: SavedRecipe) => "swapped" | NoSwap;
}

interface Asked {
  readonly suggestion: Suggestion | undefined;
  readonly week: Week;
  readonly recipes: readonly AnyRecipe[];
  readonly seed: number;
  readonly from: SavedRecipe;
  /** Chosen already. */
  readonly target: SavedRecipe | undefined;
  /** The change of the week was not saved. */
  readonly onFailure: (swap: LatestSwap) => void;
}

export const withSwap = (ids: readonly string[], { from, to }: LatestSwap) => ids.filter((id) => id !== to.id).map((id) => (id === from.id ? to.id : id));

/** Finds another recipe if none is given, and puts it in the week if the first one was there. */
export function swapIn({ suggestion, week, recipes, seed, from, target, onFailure }: Asked): LatestSwap | NoSwap {
  if (!week.recipeIds || !suggestion) return "busy";
  const found = () => replacementIn({ week, recipes, seed, swappedOut: swappedOut(week), recipeId: from.id, suggestion });
  const id = target?.id ?? found();
  const to = recipes.find((recipe) => recipe.id === id);
  if (!to) return "none";
  const latest = { from, to };
  const undo = () => {
    saveSwappedOut({ week, recipe: from, isSwappedOut: false });
    onFailure(latest);
  };
  const { recipeIds, dishes } = week;
  // The other recipe gets the same day.
  const swapped = () => withSwap(recipeIds, latest).map((each) => ({ id: each, day: dayOf(dishes, each === to.id ? from.id : each) }));
  if (recipeIds.includes(from.id) && !week.replaceWith(swapped(), undo)) return "busy";
  saveSwappedOut({ week, recipe: from, isSwappedOut: true });
  return latest;
}
