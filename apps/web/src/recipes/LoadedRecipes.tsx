import { type ReactNode, useCallback, useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { recipesTexts } from "./recipes.texts";
import type { RecipeSource, SavedRecipe } from "./saved-recipes";

/** "old": from the last time, while they are fetched again. */
export type ListStatus = "old" | "fresh" | "unreachable";

interface LoadedRecipesProps<T extends SavedRecipe> {
  list: RecipeSource<T>;
  children: (recipes: readonly T[], status: ListStatus, reload: () => Promise<void>) => ReactNode;
}

/** Shows the latest list at once, while it is fetched again. */
export function LoadedRecipes<T extends SavedRecipe>({ list, children }: LoadedRecipesProps<T>) {
  const [recipes, setRecipes] = useState(list.latest);
  const [status, setStatus] = useState<ListStatus>("old");
  const isUnreachable = status === "unreachable";
  const load = useCallback(
    () =>
      list.load().then((loaded) => {
        if (loaded === "unreachable") return setStatus(loaded);
        setRecipes(loaded);
        setStatus("fresh");
      }),
    [list],
  );
  useEffect(() => void load(), [load]);

  return (
    <>
      {isUnreachable && (
        <div className="content unreachable">
          <p role="alert">{recipes ? recipesTexts.mayBeOld : recipesTexts.unreachable}</p>
          <RetryButton className="text-button" />
        </div>
      )}
      {recipes ? children(recipes, status, load) : !isUnreachable && <p className="content">{recipesTexts.loading}</p>}
    </>
  );
}
