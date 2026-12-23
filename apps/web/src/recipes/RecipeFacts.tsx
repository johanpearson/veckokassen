import type { SavedRecipe } from "./saved-recipes";
import { recipesTexts } from "./recipes.texts";
import { SourceLink } from "./SourceLink";

export function RecipeFacts({ recipe: { minutes, servings, url } }: { recipe: SavedRecipe }) {
  return (
    <p className="facts">
      <span>{recipesTexts.minutes(minutes)}</span>
      <span>{recipesTexts.servings(servings)}</span>
      {url && <SourceLink url={url} />}
    </p>
  );
}
