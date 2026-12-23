import { Plate } from "../plates/Plate";
import { plateOf } from "./plate-of";
import { recipesTexts } from "./recipes.texts";
import type { SavedRecipe } from "./saved-recipes";

export function RecipeCard({ recipe }: { recipe: SavedRecipe }) {
  return (
    <li>
      <a href={`${import.meta.env.BASE_URL}vara-recept/${recipe.id}`}>
        <Plate ingredients={plateOf(recipe)} />
        <h2>{recipe.title}</h2>
        <span className="support">{recipesTexts.from(recipe)}</span>
      </a>
    </li>
  );
}
