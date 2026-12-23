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
  const left = [...(check?.wrong ?? [])];
  return ingredients.map(({ original }) => {
    const interpretation = interpretationOf(original);
    const place = interpretation ? left.indexOf(original) : -1;
    if (place >= 0) left.splice(place, 1);
    return { original, interpretation, isWrong: place >= 0 };
  });
}
