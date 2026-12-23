import { useRef, useState } from "react";
import { recipeTexts } from "./recipe.texts";
import { removeRecipe } from "./remove-recipe";

const texts = recipeTexts.removal;

export function OwnRecipeActions({ id, onChange }: { id: string; onChange: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"removing" | "failed">();

  const remove = async () => {
    if (status === "removing") return;
    setStatus("removing");
    if (await removeRecipe(id)) location.replace(`${import.meta.env.BASE_URL}vara-recept`);
    else setStatus("failed");
  };

  return (
    <>
      <button type="button" className="main-button" onClick={onChange}>
        {recipeTexts.change}
      </button>
      <button type="button" className="text-button" onClick={() => dialog.current?.showModal()}>
        {recipeTexts.remove}
      </button>
      <dialog ref={dialog} aria-labelledby="removal-question" aria-describedby="removal-explanation" onClose={() => setStatus(undefined)}>
        <h2 id="removal-question">{texts.question}</h2>
        <p id="removal-explanation">{texts.explanation}</p>
        <output>{status && texts[status]}</output>
        <button type="button" className="text-button" onClick={() => dialog.current?.close()}>
          {texts.cancel}
        </button>
        <button type="button" className="main-button" onClick={remove}>
          {texts.confirm}
        </button>
      </dialog>
    </>
  );
}
