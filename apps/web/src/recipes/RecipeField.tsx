import { plateFor } from "@veckokassen/domain";
import { Plate } from "../plates/Plate";
import { HeartButton } from "./HeartButton";
import { isOwn } from "./is-own";
import type { Recipe } from "./load-recipe";
import { plateOf } from "./plate-of";
import { recipeTexts } from "./recipe.texts";

/** The colored field with the plate, the way back and the heart. */
export function RecipeField({ recipe, listUrl }: { recipe: Recipe; listUrl: string }) {
  const plate = plateOf(recipe);
  // The pasta plate's rim has the same color as the usual field.
  const color = plateFor(plate).palette === "pasta" ? "recipe-field recipe-field-blue" : "recipe-field";
  return (
    <header className={color}>
      <Plate {...plate} />
      <a className="round-button" href={listUrl} aria-label={recipeTexts.back(listUrl)}>
        <svg viewBox="0 0 22 22" width="22" aria-hidden="true">
          <path d="M13.5 4.5L7 11L13.5 17.5" />
        </svg>
      </a>
      {/* Without the heart nobody would find an own recipe again. It is removed instead. */}
      {!isOwn(recipe) && <HeartButton recipe={recipe} />}
    </header>
  );
}
