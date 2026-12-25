import { understand } from "./own-row";
import type { RecipeRow, SavedRecipe } from "./saved-recipes";

function readRow(row: RecipeRow): RecipeRow {
  if (row.status !== "unsure") return row;
  const understood = understand(row.original);
  if (!understood.confident) return row;
  const { original, item, amount, unit } = understood;
  return { status: "clear", original, item, amount, unit };
}

/** The app may read more rows now than when a recipe from ReceptAPI was saved, and the same recipe is not fetched again. */
export const readAgain = <T extends Pick<SavedRecipe, "ingredients">>(recipe: T): T => ({ ...recipe, ingredients: recipe.ingredients.map(readRow) });
