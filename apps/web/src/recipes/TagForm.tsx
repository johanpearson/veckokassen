import { hasFoodType, type RecipeTag } from "@veckokassen/domain";
import { type FormEvent, useState } from "react";
import { LeaveGuard } from "../navigation/LeaveGuard";
import type { Recipe } from "./load-recipe";
import { saveTags } from "./save-tags";
import "./TagForm.css";
import { TagPicker } from "./TagPicker";
import { tagsOf } from "./tags-of";
import { tagsTexts } from "./tags.texts";

export type TagStatus = "saving" | "failed" | undefined;

interface TagFormProps {
  recipe: Recipe;
  status: TagStatus;
  onStatus: (status: TagStatus) => void;
  onSaved: (tags: readonly RecipeTag[]) => void;
  onCancel: () => void;
}

export function TagForm({ recipe, status, onStatus, onSaved, onCancel }: TagFormProps) {
  const [chosen, setChosen] = useState<readonly RecipeTag[]>();
  const tags = chosen ?? tagsOf(recipe);
  const isSaving = status === "saving";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasFoodType(tags)) return event.currentTarget.querySelector<HTMLElement>(".tags-missing button")?.focus();
    onStatus("saving");
    if (await saveTags({ recipeId: recipe.id, tags })) onSaved(tags);
    else onStatus("failed");
  };

  return (
    <form className="tag-form" inert={isSaving} onSubmit={submit}>
      <TagPicker tags={tags} isSuggested={!chosen && !recipe.tags} isMissing={!hasFoodType(tags)} onChange={setChosen} />
      <output>{status && tagsTexts[status]}</output>
      <button type="submit" className="main-button">
        {tagsTexts.save}
      </button>
      <button type="button" className="text-button" onClick={onCancel}>
        {tagsTexts.cancel}
      </button>
      {chosen && <LeaveGuard isBusy={isSaving} />}
    </form>
  );
}
