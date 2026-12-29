import { type FormEvent, useState } from "react";
import { LeaveGuard } from "../navigation/LeaveGuard";
import type { Recipe } from "./load-recipe";
import { recipeTexts } from "./recipe.texts";
import "./RecipeNotes.css";
import { saveNotes } from "./save-notes";

export function RecipeNotes({ recipe, onSaved }: { recipe: Recipe; onSaved: (notes: string) => void }) {
  const [status, setStatus] = useState<"saving" | "saved" | "conflict" | "failed">();
  const [before, setBefore] = useState(recipe.notes);
  const [text, setText] = useState(recipe.notes);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "saving") return;
    const after = text.trim();
    setStatus("saving");
    const result = await saveNotes({ recipeId: recipe.id, before, after });
    if (result === "saved") {
      setBefore(after);
      onSaved(after);
    }
    setStatus(result);
  };

  return (
    <form className="notes" onSubmit={submit}>
      <label htmlFor="notes">{recipeTexts.notes}</label>
      <p id="notes-hint" className="support">
        {recipeTexts.notesHint}
      </p>
      <textarea
        id="notes"
        rows={3}
        maxLength={10000}
        aria-describedby="notes-hint"
        value={text}
        readOnly={status === "saving"}
        onChange={({ target }) => {
          setText(target.value);
          setStatus(undefined);
        }}
      />
      <output>{status && recipeTexts.notesStatus[status]}</output>
      <button type="submit" className="text-button">
        {recipeTexts.saveNotes}
      </button>
      {text.trim() !== before && <LeaveGuard isBusy={status === "saving"} />}
    </form>
  );
}
