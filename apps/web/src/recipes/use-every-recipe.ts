import { useEffect, useState } from "react";
import { allRecipes } from "./saved-recipes";

/** For the week's shopping list. undefined until they are loaded, which they are already for somebody who comes from the week. */
export function useEveryRecipe() {
  const [recipes, setRecipes] = useState(allRecipes.latest);
  useEffect(() => {
    if (!recipes) void allRecipes.load().then((loaded) => loaded !== "unreachable" && setRecipes(loaded));
  }, [recipes]);
  return recipes;
}
