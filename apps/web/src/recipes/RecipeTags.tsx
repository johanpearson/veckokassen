import { hasFoodType, type RecipeTag } from "@veckokassen/domain";
import { useState } from "react";
import type { Recipe } from "./load-recipe";
import "./RecipeTags.css";
import { TagSheet } from "./TagSheet";
import { tagsOf } from "./tags-of";
import { tagsTexts } from "./tags.texts";

interface RecipeTagsProps {
  recipe: Recipe;
  onSaved: (tags: readonly RecipeTag[]) => void;
}

/** What kind of food it is. Only the household's own and imported recipes can be changed. */
export function RecipeTags({ recipe, onSaved }: RecipeTagsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const tags = tagsOf(recipe);
  return (
    <div className="recipe-tags">
      <p>{tagsTexts.summary({ ...recipe, tags })}</p>
      {recipe.householdId !== null && (
        <button type="button" className="text-button" aria-haspopup="dialog" aria-label={hasFoodType(tags) ? tagsTexts.changeLabel : undefined} onClick={() => setIsOpen(true)}>
          {hasFoodType(tags) ? tagsTexts.change : tagsTexts.choose}
        </button>
      )}
      {isOpen && <TagSheet recipe={recipe} onSaved={onSaved} onClose={() => setIsOpen(false)} />}
    </div>
  );
}
