import { nutritionTexts } from "./nutrition.texts";

/** The license asks for this wherever something from them is shown, see docs/sources/livsmedelsverket.md. */
export const NutritionSource = () => (
  <div className="nutrition-source">
    <a className="source" href="https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen" target="_blank" rel="noreferrer">
      {nutritionTexts.source}
    </a>
    <a className="source" href="https://creativecommons.org/licenses/by/4.0/deed.sv" target="_blank" rel="noreferrer">
      {nutritionTexts.license}
    </a>
  </div>
);
