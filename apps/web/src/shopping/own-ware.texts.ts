import { ownWare } from "@veckokassen/domain";
import { quantityText } from "../recipes/quantity.texts";
import type { ListRow } from "./list-rows";

/** undefined when it is only from the recipes. */
export function ownText({ item, recipe, own, apart }: ListRow): string | undefined {
  if (own.length === 0) return undefined;
  if (!recipe) return "Egen vara";
  // Then it is already in the amount.
  if (apart.length === 0 && own.some(({ text }) => ownWare(text).quantity)) return "Till recept och det ni skrev själva";
  return `Till recept, och ni har skrivit upp ${apart.map(quantityText).join(" + ") || item.name}`;
}
