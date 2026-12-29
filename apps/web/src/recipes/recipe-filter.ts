import { hasTraitsForCertain, nutritionOf, type NutritionTrait } from "@veckokassen/domain";
import { isOwn } from "./is-own";
import type { SavedRecipe } from "./saved-recipes";

export interface RecipeFilter {
  readonly tab: "all" | "web" | "own";
  /** Part of the name or of an ingredient. */
  readonly query: string;
  /** A recipe must have all of them. */
  readonly traits: readonly NutritionTrait[];
}

const inTab: Readonly<Record<RecipeFilter["tab"], (recipe: SavedRecipe) => boolean>> = { all: () => true, web: ({ url }) => url !== null, own: isOwn };

export function matching(recipes: readonly SavedRecipe[], { tab, query, traits }: RecipeFilter): SavedRecipe[] {
  const wanted = query.trim().toLowerCase();
  const isWanted = (text: string) => text.toLowerCase().includes(wanted);
  return recipes
    .filter(inTab[tab])
    .filter(({ title, ingredients }) => isWanted(title) || ingredients.some((row) => isWanted(row.original) || (row.status === "clear" && isWanted(row.item))))
    .filter((recipe) => traits.length === 0 || hasTraitsForCertain(nutritionOf(recipe), traits));
}

/** How many recipes the traits leave out only because their nutrition is not known, or not for all rows. */
export const countWithoutNutrition = (recipes: readonly SavedRecipe[], filter: RecipeFilter) =>
  matching(recipes, { ...filter, traits: [] }).filter((recipe) => ["unknown", "atLeast"].includes(nutritionOf(recipe).kind)).length;
