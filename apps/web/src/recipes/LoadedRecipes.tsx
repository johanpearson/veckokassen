import { type ReactNode, useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { recipesTexts } from "./recipes.texts";
import type { RecipeSource, SavedRecipe } from "./saved-recipes";

interface LoadedRecipesProps<T extends SavedRecipe> {
  list: RecipeSource<T>;
  /** isFresh: they are from the server, and not from the last time. */
  children: (recipes: readonly T[], isFresh: boolean) => ReactNode;
}

/** Shows the latest list at once, while it is fetched again. */
export function LoadedRecipes<T extends SavedRecipe>({ list, children }: LoadedRecipesProps<T>) {
  const [recipes, setRecipes] = useState(list.latest);
  const [isFresh, setIsFresh] = useState(false);
  const [isUnreachable, setIsUnreachable] = useState(false);
  useEffect(() => {
    void list.load().then((loaded) => {
      if (loaded === "unreachable") return setIsUnreachable(true);
      setRecipes(loaded);
      setIsFresh(true);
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
      {recipes ? children(recipes, isFresh) : !isUnreachable && <p className="content">{recipesTexts.loading}</p>}
    </>
  );
}
