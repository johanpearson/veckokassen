import type { ListRow } from "./list-rows";

/** undefined when it is only from the recipes. */
export function ownText({ recipe, own }: Pick<ListRow, "recipe" | "own">): string | undefined {
  if (own.length === 0) return undefined;
  return recipe ? "Till recept och det ni skrev själva" : "Egen vara";
}
