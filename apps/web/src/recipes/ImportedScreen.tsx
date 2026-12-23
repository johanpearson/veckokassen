import { type FormEvent, useEffect, useState } from "react";
import { Page } from "../design/Page";
import { draftOf } from "./draft-of";
import type { ImportedRecipe } from "./import-recipe";
import { importedTexts } from "./imported.texts";
import type { IngredientDraft } from "./ingredient-draft";
import { IngredientRow } from "./IngredientRow";
import { whatIsLeft } from "./recipe-draft";
import { RecipeFields } from "./RecipeFields";
import { saveRecipe } from "./save-recipe";
import { SourceLink } from "./SourceLink";

interface ImportedScreenProps {
  recipe: ImportedRecipe;
  onSaved: () => void;
  onBack: () => void;
}

export function ImportedScreen({ recipe, onSaved, onBack }: ImportedScreenProps) {
  const [draft, setDraft] = useState(() => draftOf(recipe));
  const [status, setStatus] = useState<"saving" | "notSaved">();
  // The new screen opens where the old one was scrolled to.
  useEffect(() => void window.scrollTo(0, 0), []);
  const left = whatIsLeft(draft);

  const changeRow = (changed: IngredientDraft, next: IngredientDraft) =>
    setDraft((current) => ({ ...current, ingredients: current.ingredients.map((row) => (row === changed ? next : row)) }));
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (left) return event.currentTarget.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    setStatus("saving");
    if (await saveRecipe(draft, recipe.url)) onSaved();
    else setStatus("notSaved");
  };

  return (
    <Page title={importedTexts.title}>
      <form className="form" noValidate onSubmit={submit}>
        <RecipeFields draft={draft} left={left} onChange={setDraft} />
        <p className="facts">
          {importedTexts.source} <SourceLink url={recipe.url} />
        </p>
        <h2>{importedTexts.ingredients}</h2>
        <ul className="rows">
          {draft.ingredients.map((row, index) => (
            // The same row can be written twice, and rows never move.
            <IngredientRow key={index} row={row} onChange={(next) => changeRow(row, next)} />
          ))}
        </ul>
        <output className="left">{left ? importedTexts.left(left) : status && importedTexts[status]}</output>
        <button type="submit" className="main-button" disabled={status === "saving"}>
          {importedTexts.save}
        </button>
        <button type="button" className="text-button" onClick={onBack}>
          {importedTexts.back}
        </button>
      </form>
    </Page>
  );
}
