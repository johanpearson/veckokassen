import { useRef, useState } from "react";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { LeaveGuard } from "../navigation/LeaveGuard";
import { goTo } from "../navigation/navigation";
import { recipeTexts } from "./recipe.texts";
import { recipesUrl } from "./recipes-url";
import { removeRecipe } from "./remove-recipe";

const texts = recipeTexts.removal;

export function OwnRecipeActions({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"removing" | "failed">();
  const isRemoving = status === "removing";

  const remove = async () => {
    if (isRemoving) return;
    setStatus("removing");
    if (await removeRecipe(id)) goTo({ path: recipesUrl });
    else setStatus("failed");
  };

  /** Chrome closes the dialog after a few presses on Escape, also while the recipe is being removed. */
  const close = () => setStatus((current) => (current === "removing" ? current : undefined));

  return (
    <>
      <a className="main-button" href={`${recipesUrl}/${id}/andra`}>
        {recipeTexts.change}
      </a>
      <button type="button" className="text-button" onClick={() => dialog.current?.showModal()}>
        {recipeTexts.remove}
      </button>
      <ConfirmDialog ref={dialog} texts={texts} status={status && texts[status]} isBusy={isRemoving} onConfirm={remove} onClose={close} />
      {isRemoving && <LeaveGuard isBusy />}
    </>
  );
}
