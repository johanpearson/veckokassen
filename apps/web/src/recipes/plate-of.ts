import { plateIngredient } from "@veckokassen/domain";
import type { SavedRecipe } from "./saved-recipes";

/** What to draw on the recipe's plate. */
export const plateOf = ({ ingredients }: SavedRecipe) => ingredients.flatMap((row) => (row.status === "clear" ? [plateIngredient(row)] : []));
