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

/** Mixes the starter pack the same way every time. 29 and 71 have no common factor, so no two of its 71 recipes get the same place. */
const place = ({ id }: CheckedRecipe) => (Number(id.slice(-12)) * 29) % 71;

/** All imported recipes, and as many from the starter pack as it takes. More imported ones only shorten the end of the list. */
export function sampleOf(recipes: readonly CheckedRecipe[]) {
  const imported = recipes.filter(({ url }) => url !== null);
  const pack = recipes.filter(({ householdId }) => householdId === null).toSorted((a, b) => place(a) - place(b));
  return { imported, starter: pack.slice(0, Math.max(0, size - Math.max(fewestImported, imported.length))) };
}
