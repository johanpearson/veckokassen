import { interpretationOf } from "./interpretation";
import type { CheckedRecipe } from "./sample";

/** By place, since the same row can be written twice. */
export interface CheckedRow {
  readonly original: string;
  readonly interpretation: ReturnType<typeof interpretationOf>;
  readonly isWrong: boolean;
}

/** A row that has become unsure since the last check is no longer wrong. */
export function rowsToCheck({ ingredients, check }: CheckedRecipe): CheckedRow[] {
  const wrong = new Set(check?.wrong);
  return ingredients.map(({ original }) => {
    const interpretation = interpretationOf(original);
    return { original, interpretation, isWrong: interpretation ? wrong.has(original) : false };
  });
}
