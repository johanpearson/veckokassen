import { nutritionTraits, type StyleWishes } from "@veckokassen/domain";
import { NutritionSource } from "../recipes/NutritionSource";
import { nutritionTexts } from "../recipes/nutrition.texts";

/** The limits and where the values are from. Nothing without a wish about nutrition. */
export function WishedNutrition({ wishes }: { wishes: StyleWishes }) {
  const chosen = nutritionTraits.filter((trait) => wishes[trait]);
  return (
    chosen.length > 0 && (
      <>
        <p className="support">{nutritionTexts.limits(chosen)}</p>
        <NutritionSource />
      </>
    )
  );
}
