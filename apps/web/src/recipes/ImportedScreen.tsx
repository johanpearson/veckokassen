import { draftOf } from "./draft-of";
import type { ImportedRecipe } from "./import-recipe";
import { importedTexts } from "./imported.texts";
import { IngredientRows } from "./IngredientRows";
import { RecipeForm } from "./RecipeForm";
import { saveRecipe } from "./save-recipe";
import { SourceLink } from "./SourceLink";

interface ImportedScreenProps {
  recipe: ImportedRecipe;
  onSaved: () => void;
  onBack: () => void;
}

export function ImportedScreen({ recipe, onSaved, onBack }: ImportedScreenProps) {
  return (
    <RecipeForm title={importedTexts.title} back={importedTexts.back} start={draftOf(recipe)} save={(draft) => saveRecipe(draft, recipe.url)} onSaved={onSaved} onBack={onBack}>
      {({ draft, onChange }) => (
        <>
          <p className="facts">
            {importedTexts.source} <SourceLink url={recipe.url} />
          </p>
          <h2>{importedTexts.ingredients}</h2>
          <IngredientRows rows={draft.ingredients} onChange={(ingredients) => onChange({ ...draft, ingredients })} />
        </>
      )}
    </RecipeForm>
  );
}
