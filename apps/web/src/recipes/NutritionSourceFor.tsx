import { nutritionOf } from "@veckokassen/domain";
import { NutritionSource } from "./NutritionSource";
import { nutritionTexts } from "./nutrition.texts";
import type { SavedRecipe } from "./saved-recipes";

interface NutritionSourceForProps {
  recipes: readonly SavedRecipe[];
  /** The nutrition has decided which recipes are here, even when that is none. */
  isFiltered?: boolean;
}

/** Below a list of recipes. Nothing when the nutrition is neither shown nor used. */
export const NutritionSourceFor = ({ recipes, isFiltered = false }: NutritionSourceForProps) =>
  (isFiltered || recipes.some((recipe) => nutritionOf(recipe).kind !== "unknown")) && (
    <div className="from-source">
      <p className="support">{nutritionTexts.counted}</p>
      <NutritionSource />
    </div>
  );
