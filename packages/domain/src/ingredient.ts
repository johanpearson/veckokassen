import { otherAmount } from "./ingredient-alternative.ts";
import { readRow, type Understood } from "./read-row.ts";

export type ParsedIngredient =
  | ({ readonly confident: true; readonly original: string } & Understood)
  /** Not understood. It may contain anything, also something a person is allergic to. */
  | { readonly confident: false; readonly original: string };

/** Reads one ingredient row in Swedish. Any part that is not understood makes the whole row unsure. */
export function parseIngredient(original: string): ParsedIngredient {
  const understood = readRow(original) ?? otherAmount(original);
  return understood ? { confident: true, original, ...understood } : { confident: false, original };
}
