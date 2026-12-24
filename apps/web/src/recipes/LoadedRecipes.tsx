import { type ReactNode, useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { recipesTexts } from "./recipes.texts";
import type { RecipeSource, SavedRecipe } from "./saved-recipes";

/** Shows the latest list at once, while it is fetched again. */
export function LoadedRecipes({ list, children }: { list: RecipeSource; children: (recipes: readonly SavedRecipe[]) => ReactNode }) {
  const [recipes, setRecipes] = useState(list.latest);
  const [isUnreachable, setIsUnreachable] = useState(false);
  useEffect(() => {
    void list.load().then((loaded) => {
      if (loaded === "unreachable") setIsUnreachable(true);
      else setRecipes(loaded);
    });
  }, [list]);

  return (
    <>
      {isUnreachable && (
        <div className="content unreachable">
          <p role="alert">{recipes ? recipesTexts.mayBeOld : recipesTexts.unreachable}</p>
          <RetryButton className="text-button" />
        </div>
      )}
      {recipes ? children(recipes) : !isUnreachable && <p className="content">{recipesTexts.loading}</p>}
    </>
  );
}
