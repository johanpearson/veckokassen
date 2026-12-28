import { nutritionOf } from "@veckokassen/domain";
import { NutritionSource } from "./NutritionSource";
import { nutritionTexts } from "./nutrition.texts";
import type { SavedRecipe } from "./saved-recipes";

/** Below a list of recipes. Nothing when none of them shows its nutrition. */
export const NutritionSourceFor = ({ recipes }: { recipes: readonly SavedRecipe[] }) =>
  recipes.some((recipe) => nutritionOf(recipe).kind === "known") && (
    <div className="from-source">
      <p className="support">{nutritionTexts.counted}</p>
      <NutritionSource />
    </div>
  );
