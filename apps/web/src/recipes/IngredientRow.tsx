import type { ImportedIngredient } from "./import-recipe";
import { importedTexts } from "./imported.texts";

export function IngredientRow({ ingredient }: { ingredient: ImportedIngredient }) {
  const { original } = ingredient;
  if (!ingredient.confident) {
    return (
      <li>
        <span>{original}</span>
        <strong className="unsure">{importedTexts.unsure}</strong>
      </li>
    );
  }
  const understood = [ingredient.amount?.toLocaleString("sv-SE", { maximumFractionDigits: 2 }), ingredient.unit, ingredient.item].filter(Boolean).join(" ");
  const isSame = understood.toLowerCase() === original.toLowerCase();
  return (
    <li>
      <span>{understood}</span>
      {!isSame && <span className="support">{importedTexts.written(ingredient)}</span>}
    </li>
  );
}
