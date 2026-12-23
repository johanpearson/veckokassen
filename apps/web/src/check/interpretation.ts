import { nameOf, parseIngredient } from "@veckokassen/domain";
import { quantityText } from "../recipes/quantity.texts";

/** How the parser reads the row now, whatever the household has corrected. undefined when it is unsure. */
export function interpretationOf(original: string) {
  const parsed = parseIngredient(original);
  if (!parsed.confident) return undefined;
  return { quantity: parsed.quantity ? quantityText(parsed.quantity) : "", item: nameOf(parsed), notes: parsed.notes };
}
