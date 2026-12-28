import { Plate } from "../plates/Plate";
import { HeartButton } from "./HeartButton";
import { isOwn } from "./is-own";
import type { Recipe } from "./load-recipe";
import { plateOf } from "./plate-of";
import { recipeTexts } from "./recipe.texts";

/** The plate, large, the way back and the heart. */
export function RecipeField({ recipe, backTo }: { recipe: Recipe; backTo: string }) {
  return (
    <header className="recipe-field">
      <Plate {...plateOf(recipe)} />
      <a className="round-button" href={backTo} aria-label={recipeTexts.back(backTo)}>
        <svg viewBox="0 0 22 22" width="22" aria-hidden="true">
          <path d="M13.5 4.5L7 11L13.5 17.5" />
        </svg>
      </a>
      {/* Without the heart nobody would find an own recipe again. It is removed instead. */}
      {!isOwn(recipe) && <HeartButton recipe={recipe} />}
    </header>
  );
}
