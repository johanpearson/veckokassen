import { Surface } from "../components/Surface";
import { draftOf } from "./draft-of";
import type { ImportedRecipe } from "./import-recipe";
import { importedTexts } from "./imported.texts";
import { IngredientRows } from "./IngredientRows";
import { RecipeForm } from "./RecipeForm";
import { recipesUrl } from "./recipes-url";
import { saveRecipe } from "./save-recipe";
import { SourceLink } from "./SourceLink";

interface ImportedScreenProps {
  recipe: ImportedRecipe;
  onSaved: () => void;
}

export function ImportedScreen({ recipe, onSaved }: ImportedScreenProps) {
  return (
    <RecipeForm title={importedTexts.title} back={importedTexts.back} start={draftOf(recipe)} save={(draft) => saveRecipe(draft, recipe.url)} onSaved={onSaved} backTo={recipesUrl}>
      {({ draft, onChange }) => (
        <>
          <p className="facts">
            {importedTexts.source} <SourceLink url={recipe.url} />
          </p>
          <Surface look="milk" className="form-card">
            <h2>{importedTexts.ingredients}</h2>
            <IngredientRows rows={draft.ingredients} onChange={(ingredients) => onChange({ ...draft, ingredients })} />
          </Surface>
        </>
      )}
    </RecipeForm>
  );
}
