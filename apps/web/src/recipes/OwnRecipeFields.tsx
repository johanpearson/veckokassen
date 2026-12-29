import { useRef } from "react";
import { Surface } from "../components/Surface";
import { importedTexts } from "./imported.texts";
import type { IngredientDraft } from "./ingredient-draft";
import { IngredientRows } from "./IngredientRows";
import { withNewRow } from "./own-row";
import { ownRecipeTexts } from "./own-recipe.texts";
import type { FormPart } from "./RecipeForm";

export function OwnRecipeFields({ draft, left, onChange }: FormPart) {
  const newRow = useRef<HTMLInputElement>(null);
  const setRows = (ingredients: readonly IngredientDraft[]) => onChange({ ...draft, ingredients });

  const add = () => {
    onChange(withNewRow(draft));
    newRow.current?.focus();
  };
  const remove = (removed: IngredientDraft) => {
    setRows(draft.ingredients.filter((row) => row !== removed));
    // The pressed button disappears.
    newRow.current?.focus();
  };

  return (
    <>
      <Surface look="milk" className="form-card">
        <h2>{importedTexts.ingredients}</h2>
        <IngredientRows rows={draft.ingredients} onChange={setRows} onRemove={remove} />
        <label htmlFor="new-ingredient">{ownRecipeTexts.newIngredient}</label>
        <p id="new-ingredient-hint" className="support">
          {ownRecipeTexts.ingredientHint}
        </p>
        <div className="add-row">
          <input
            id="new-ingredient"
            ref={newRow}
            autoCapitalize="none"
            autoComplete="off"
            enterKeyHint="enter"
            aria-describedby="new-ingredient-hint"
            aria-invalid={left?.everyRowSkipped}
            value={draft.newRow}
            onChange={({ target }) => onChange({ ...draft, newRow: target.value })}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              add();
            }}
          />
          <button type="button" className="text-button" onClick={add}>
            {ownRecipeTexts.add}
          </button>
        </div>
      </Surface>
      <Surface look="milk" className="form-card">
        <label htmlFor="steps">{ownRecipeTexts.steps}</label>
        <textarea id="steps" rows={6} maxLength={20000} value={draft.steps} onChange={({ target }) => onChange({ ...draft, steps: target.value })} />
      </Surface>
    </>
  );
}
