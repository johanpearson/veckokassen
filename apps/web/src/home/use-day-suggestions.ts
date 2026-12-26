import { useState } from "react";
import { allRecipes, type SavedRecipe } from "../recipes/saved-recipes";
import { suggestionFor } from "../week/suggestion-for";
import { swappedOut } from "../week/swapped-out";
import { seedOf } from "../week/use-suggestion";
import { loadWeek } from "../week/week-recipes";

const most = 4;

/** The same as Välj recept suggests, without those that are in the week. */
async function suggestionsFor(name: string): Promise<readonly SavedRecipe[] | "unreachable"> {
  const [week, recipes] = await Promise.all([loadWeek(name), allRecipes.load()]);
  if (week === "unreachable" || recipes === "unreachable") return "unreachable";
  const { suggestion } = suggestionFor({ name, week, recipes, seed: seedOf(name), swappedOut: swappedOut({ name }) });
  const ids = suggestion.recipeIds.filter((id) => !week.recipeIds.includes(id));
  return ids.slice(0, most).flatMap((id) => recipes.filter((recipe) => recipe.id === id));
}

/** Some recipes for an empty day. undefined until they are loaded. */
export function useDaySuggestions(week: string) {
  const [recipes, setRecipes] = useState<Awaited<ReturnType<typeof suggestionsFor>>>();
  const load = () => {
    setRecipes(undefined);
    void suggestionsFor(week).then(setRecipes);
  };
  return { recipes, load };
}
