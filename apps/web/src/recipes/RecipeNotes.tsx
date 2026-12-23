import { type FormEvent, useState } from "react";
import type { Recipe } from "./load-recipe";
import { recipeTexts } from "./recipe.texts";
import { saveNotes } from "./save-notes";

export function RecipeNotes({ recipe }: { recipe: Recipe }) {
  const [status, setStatus] = useState<"saving" | "saved" | "failed">();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("notes")).trim();
    setStatus("saving");
    setStatus((await saveNotes({ recipeId: recipe.id, text })) ? "saved" : "failed");
  };

  return (
    <form className="notes" onSubmit={submit}>
      <label htmlFor="notes">{recipeTexts.notes}</label>
      <p id="notes-hint" className="support">
        {recipeTexts.notesHint}
      </p>
      <textarea id="notes" name="notes" rows={3} maxLength={10000} aria-describedby="notes-hint" defaultValue={recipe.notes} onChange={() => setStatus(undefined)} />
      <output>{status && recipeTexts.notesStatus[status]}</output>
      <button type="submit" className="text-button">
        {recipeTexts.saveNotes}
      </button>
    </form>
  );
}
