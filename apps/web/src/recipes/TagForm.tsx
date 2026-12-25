import { hasFoodType, type RecipeTag } from "@veckokassen/domain";
import { type FormEvent, useState } from "react";
import { LeaveGuard } from "../navigation/LeaveGuard";
import type { Recipe } from "./load-recipe";
import { saveTags } from "./save-tags";
import { TagPicker } from "./TagPicker";
import { tagsOf } from "./tags-of";
import { tagsTexts } from "./tags.texts";

interface TagFormProps {
  recipe: Recipe;
  onSaved: (tags: readonly RecipeTag[]) => void;
  onCancel: () => void;
}

export function TagForm({ recipe, onSaved, onCancel }: TagFormProps) {
  const [chosen, setChosen] = useState<readonly RecipeTag[]>();
  const [status, setStatus] = useState<"saving" | "failed">();
  const tags = chosen ?? tagsOf(recipe);
  const isSaving = status === "saving";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasFoodType(tags)) return event.currentTarget.querySelector<HTMLElement>(".tags-missing button")?.focus();
    setStatus("saving");
    if (await saveTags({ recipeId: recipe.id, tags })) onSaved(tags);
    else setStatus("failed");
  };

  return (
    <form className="tag-form" inert={isSaving} onSubmit={submit}>
      <TagPicker tags={tags} isSuggested={!chosen && !recipe.tags} isMissing={!hasFoodType(tags)} onChange={setChosen} />
      <output>{status && tagsTexts[status]}</output>
      <div className="tag-buttons">
        <button type="button" className="text-button" onClick={onCancel}>
          {tagsTexts.cancel}
        </button>
        <button type="submit" className="text-button">
          {tagsTexts.save}
        </button>
      </div>
      {chosen && <LeaveGuard isBusy={isSaving} />}
    </form>
  );
}
