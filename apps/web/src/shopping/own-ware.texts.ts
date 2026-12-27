import { ownWare } from "@veckokassen/domain";
import { quantityText } from "../recipes/quantity.texts";
import type { ListRow } from "./list-rows";

/** undefined when it is only from the recipes. */
export function ownText({ recipe, own, apart }: ListRow): string | undefined {
  if (own.length === 0) return undefined;
  if (!recipe) return "Egen vara";
  if (apart.length > 0) return `och en egen, ${apart.map(quantityText).join(" + ")}`;
  // Otherwise it would sound like one more than the amount.
  return own.some(({ text }) => ownWare(text).quantity) ? "till recept och en egen" : "och en egen";
}
