import { isOwn } from "./is-own";
import type { SavedRecipe } from "./saved-recipes";

export interface RecipeFilter {
  readonly tab: "all" | "web" | "own";
  /** Part of the name or of an ingredient. */
  readonly query: string;
}

const inTab: Readonly<Record<RecipeFilter["tab"], (recipe: SavedRecipe) => boolean>> = { all: () => true, web: ({ url }) => url !== null, own: isOwn };

export function matching(recipes: readonly SavedRecipe[], { tab, query }: RecipeFilter): SavedRecipe[] {
  const wanted = query.trim().toLowerCase();
  const isWanted = (text: string) => text.toLowerCase().includes(wanted);
  return recipes.filter(inTab[tab]).filter(({ title, ingredients }) => isWanted(title) || ingredients.some((row) => isWanted(row.original) || (row.status === "clear" && isWanted(row.item))));
}
