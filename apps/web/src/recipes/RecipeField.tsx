import { plateFor, plateIngredient } from "@veckokassen/domain";
import { Plate } from "../plates/Plate";
import { HeartButton } from "./HeartButton";
import type { Recipe } from "./load-recipe";
import { recipeTexts } from "./recipe.texts";

/** The colored field with the plate, the way back and the heart. */
export function RecipeField({ recipe }: { recipe: Recipe }) {
  const ingredients = recipe.ingredients.flatMap((row) => (row.status === "clear" ? [plateIngredient(row)] : []));
  // The pasta plate's rim has the same color as the usual field.
  const color = plateFor(ingredients).palette === "pasta" ? "recipe-field recipe-field-blue" : "recipe-field";
  return (
    <header className={color}>
      <Plate ingredients={ingredients} />
      <a className="round-button" href={`${import.meta.env.BASE_URL}vara-recept`} aria-label={recipeTexts.back}>
        <svg viewBox="0 0 22 22" width="22" aria-hidden="true">
          <path d="M13.5 4.5L7 11L13.5 17.5" />
        </svg>
      </a>
      <HeartButton recipe={recipe} />
    </header>
  );
}
