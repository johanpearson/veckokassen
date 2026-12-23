import { useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { RecipeList } from "./RecipeList";
import { recipesTexts } from "./recipes.texts";
import { latestSavedRecipes, loadSavedRecipes, type SavedRecipe } from "./saved-recipes";

export function SavedRecipes() {
  const [recipes, setRecipes] = useState<SavedRecipe[] | undefined>(latestSavedRecipes);
  const [isUnreachable, setIsUnreachable] = useState(false);
  useEffect(() => {
    void loadSavedRecipes().then((loaded) => {
      if (loaded === "unreachable") setIsUnreachable(true);
      else setRecipes(loaded);
    });
  }, []);

  return (
    <>
      {isUnreachable && (
        <div className="content unreachable">
          <p role="alert">{recipes ? recipesTexts.mayBeOld : recipesTexts.unreachable}</p>
          <RetryButton className="text-button" />
        </div>
      )}
      {recipes ? <RecipeList recipes={recipes} /> : !isUnreachable && <p className="content">{recipesTexts.loading}</p>}
    </>
  );
}
