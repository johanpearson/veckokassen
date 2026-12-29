import "../components/Surface.css";
import { Plate } from "../plates/Plate";
import { plateOf } from "./plate-of";
import { recipesTexts } from "./recipes.texts";
import type { SavedRecipe } from "./saved-recipes";
import { recipesUrl } from "./recipes-url";

export function RecipeCard({ recipe }: { recipe: SavedRecipe }) {
  return (
    <li className="surface-milk">
      <a href={`${recipesUrl}/${recipe.id}`}>
        <Plate {...plateOf(recipe)} />
        <div>
          <h2>{recipe.title}</h2>
          <span className="support">{recipesTexts.facts(recipe)}</span>
        </div>
      </a>
    </li>
  );
}
