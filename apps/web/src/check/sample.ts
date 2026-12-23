import type { SavedRecipe } from "../recipes/saved-recipes";

/** How the rows were read when the recipe was checked. */
export interface Check {
  total: number;
  unsure: number;
  /** The rows, as written, that were wrong without being marked as unsure. */
  wrong: string[];
}

export type CheckedRecipe = Pick<SavedRecipe, "id" | "title" | "url" | "householdId" | "ingredients"> & { check: Check | undefined };

const size = 50;
export const fewestImported = 10;

// shortcut: made for the 71 recipes of today, change the numbers when the pack grows. 29 and 71 have no common factor, so every recipe gets a place of its own.
const mixedPlace = ({ id }: CheckedRecipe) => (Number(id.slice(-12)) * 29) % 71;

/** All imported recipes, and as many from the starter pack as it takes. More imported ones shorten the end of the list, but never remove what is checked. */
export function sampleOf(recipes: readonly CheckedRecipe[]) {
  const imported = recipes.filter(({ url }) => url !== null);
  const pack = recipes.filter(({ householdId }) => householdId === null).toSorted((a, b) => mixedPlace(a) - mixedPlace(b));
  const count = size - Math.max(fewestImported, imported.length);
  return { imported, starter: pack.filter(({ check }, index) => index < count || check) };
}
