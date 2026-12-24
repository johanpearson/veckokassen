import { headingsIn } from "@veckokassen/domain";
import { interpretationOf } from "./interpretation";
import type { CheckedRecipe } from "./sample";

/** By place, since the same row can be written twice. */
export interface CheckedRow {
  readonly original: string;
  readonly interpretation: ReturnType<typeof interpretationOf>;
  readonly isWrong: boolean;
  readonly isHeading: boolean;
}

interface RecipeWithRows extends Pick<CheckedRecipe, "check"> {
  readonly ingredients: readonly { readonly original: string }[];
}

/** A row that has become unsure since the last check is no longer wrong. */
export function rowsToCheck({ ingredients, check }: RecipeWithRows): CheckedRow[] {
  const left = [...(check?.wrong ?? [])];
  const areHeadings = headingsIn(ingredients.map(({ original }) => original));
  return ingredients.map(({ original }, index) => {
    const isHeading = areHeadings[index] === true;
    const interpretation = isHeading ? { quantity: "", item: original, notes: [] } : interpretationOf(original);
    const place = interpretation ? left.indexOf(original) : -1;
    if (place >= 0) left.splice(place, 1);
    return { original, interpretation, isWrong: place >= 0, isHeading };
  });
}
