import { nutritionOf } from "@veckokassen/domain";
import { NutritionSource } from "./NutritionSource";
import { endsOf, nutritionTexts } from "./nutrition.texts";
import "./RecipeNutrition.css";
import type { SavedRecipe } from "./saved-recipes";

export function RecipeNutrition({ recipe }: { recipe: SavedRecipe }) {
  const nutrition = nutritionOf(recipe);
  return (
    <section>
      <h2>{nutritionTexts.title}</h2>
      {nutrition.kind === "unknown" ? (
        <p className="support">{nutritionTexts.unknown(nutrition.rows)}</p>
      ) : (
        <>
          <dl className="nutrients">
            {nutritionTexts.values(endsOf(nutrition)).map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="support">{nutritionTexts.counted}</p>
          {nutrition.kind === "span" && <p className="support">{nutritionTexts.span}</p>}
          {nutrition.kind === "atLeast" && <p className="support">{nutritionTexts.without(nutrition.without)}</p>}
          {nutrition.similar.length + nutrition.leftOut.length > 0 && (
            <details className="folded how-counted">
              <summary>{nutritionTexts.howCounted}</summary>
              {nutrition.similar.length > 0 && <p className="support">{nutritionTexts.similar(nutrition.similar)}</p>}
              {nutrition.leftOut.length > 0 && <p className="support">{nutritionTexts.leftOut(nutrition.leftOut)}</p>}
            </details>
          )}
          <NutritionSource />
        </>
      )}
    </section>
  );
}
