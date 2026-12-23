import { readAmount } from "./ingredient-amount.ts";
import { readItems } from "./ingredient-items.ts";
import { essentials } from "./ingredient-text.ts";
import { nameOf } from "./name-of.ts";

/** The name in a row like "naanbröd", where only the amount is missing. undefined when more than that is unclear. */
export function nameWithoutAmount(original: string): string | undefined {
  const { row = "" } = essentials(original) ?? {};
  const found = readAmount(row).kind === "none" ? readItems(row, null) : undefined;
  return found && nameOf(found);
}
