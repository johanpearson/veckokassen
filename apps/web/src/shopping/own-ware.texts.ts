import type { ListRow } from "./list-rows";
import { isOnMat } from "./on-list";

/** undefined when it is only from the recipes, and on a list where everything is their own. */
export function ownText(row: Pick<ListRow, "recipe" | "own">): string | undefined {
  if (row.own.length === 0 || !isOnMat(row)) return undefined;
  return row.recipe ? "Till recept och det ni skrev själva" : "Egen vara";
}
