import { hasFoodType, type RecipeTag } from "@veckokassen/domain";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Recipe } from "./load-recipe";
import { TagForm } from "./TagForm";
import { tagsOf } from "./tags-of";
import { tagsTexts } from "./tags.texts";

interface RecipeTagsProps {
  recipe: Recipe;
  onSaved: (tags: readonly RecipeTag[]) => void;
}

/** What kind of food it is. Only the household's own and imported recipes can be changed. */
export function RecipeTags({ recipe, onSaved }: RecipeTagsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const element = useRef<HTMLDivElement>(null);
  /** The pressed button disappears, so the focus moves to what replaced it. */
  const show = (next: boolean) => {
    flushSync(() => setIsOpen(next));
    element.current?.querySelector("button")?.focus();
  };
  const close = () => show(false);
  const save = (tags: readonly RecipeTag[]) => {
    onSaved(tags);
    close();
  };

  const tags = tagsOf(recipe);
  return (
    <div ref={element} className="recipe-tags">
      <div>
        <p>{tagsTexts.summary({ ...recipe, tags })}</p>
        {recipe.householdId !== null && !isOpen && (
          <button type="button" className="text-button" aria-label={hasFoodType(tags) ? tagsTexts.changeLabel : undefined} onClick={() => show(true)}>
            {hasFoodType(tags) ? tagsTexts.change : tagsTexts.choose}
          </button>
        )}
      </div>
      {isOpen && <TagForm recipe={recipe} onSaved={save} onCancel={close} />}
    </div>
  );
}
