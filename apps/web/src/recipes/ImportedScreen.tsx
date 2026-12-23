import { useEffect } from "react";
import { Page } from "../design/Page";
import type { ImportedRecipe } from "./import-recipe";
import { importedTexts } from "./imported.texts";
import { IngredientRow } from "./IngredientRow";

export function ImportedScreen({ recipe, onBack }: { recipe: ImportedRecipe; onBack: () => void }) {
  const { title, url, ingredients } = recipe;
  const unsure = ingredients.filter(({ confident }) => !confident).length;
  // The new screen opens where the old one was scrolled to.
  useEffect(() => void window.scrollTo(0, 0), []);
  return (
    <Page title={importedTexts.title}>
      <h2>{title ?? importedTexts.noTitle}</h2>
      <p className="facts">
        <span>{importedTexts.minutes(recipe)}</span>
        <span>{importedTexts.servings(recipe)}</span>
        <a href={url} target="_blank" rel="noreferrer">
          {new URL(url).hostname.replace(/^www\./, "")}
        </a>
      </p>
      <h3>{importedTexts.ingredients}</h3>
      <p>{unsure === 0 ? importedTexts.allClear : importedTexts.unsureRows(unsure)}</p>
      <ul className="rows">
        {ingredients.map((ingredient, index) => (
          // The same row can be written twice, and the list never changes.
          <IngredientRow key={index} ingredient={ingredient} />
        ))}
      </ul>
      <p className="support">{importedTexts.notSaved}</p>
      <button type="button" className="main-button" onClick={onBack}>
        {importedTexts.back}
      </button>
    </Page>
  );
}
