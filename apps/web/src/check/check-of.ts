import { type CheckedRow, rowsToCheck } from "./rows-to-check";
import type { Check, CheckedRecipe } from "./sample";

export const checkOf = (rows: readonly CheckedRow[]): Check => ({
  total: rows.length,
  unsure: rows.filter(({ interpretation }) => !interpretation).length,
  wrong: rows.filter(({ isWrong }) => isWrong).map(({ original }) => original),
});

// shortcut: does not notice a row that is read in a new way but was understood before too, save how the rows were read if that is needed.
/** Whether the same number of rows were unsure when the recipe was checked. */
export const isCheckedNow = (recipe: CheckedRecipe) => recipe.check?.unsure === checkOf(rowsToCheck(recipe)).unsure;
