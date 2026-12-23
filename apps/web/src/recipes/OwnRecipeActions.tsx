import { type SyntheticEvent, useRef, useState } from "react";
import { recipeTexts } from "./recipe.texts";
import { removeRecipe } from "./remove-recipe";
import { recipesUrl } from "./recipes-url";

const texts = recipeTexts.removal;

export function OwnRecipeActions({ id, onChange }: { id: string; onChange: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"removing" | "failed">();

  const remove = async () => {
    if (status === "removing") return;
    setStatus("removing");
    if (await removeRecipe(id)) location.replace(recipesUrl);
    else setStatus("failed");
  };

  /** What is being removed cannot be kept. */
  const keep = (event: SyntheticEvent) => {
    if (status === "removing") event.preventDefault();
    else dialog.current?.close();
  };

  return (
    <>
      <button type="button" className="main-button" onClick={onChange}>
        {recipeTexts.change}
      </button>
      <button type="button" className="text-button" onClick={() => dialog.current?.showModal()}>
        {recipeTexts.remove}
      </button>
      <dialog ref={dialog} aria-labelledby="removal-question" aria-describedby="removal-explanation" onCancel={keep} onClose={() => setStatus(undefined)}>
        <h2 id="removal-question">{texts.question}</h2>
        <p id="removal-explanation">{texts.explanation}</p>
        <output>{status && texts[status]}</output>
        <button type="button" className="text-button" onClick={keep}>
          {texts.cancel}
        </button>
        <button type="button" className="main-button" onClick={remove}>
          {texts.confirm}
        </button>
      </dialog>
    </>
  );
}
