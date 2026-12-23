import { useEffect, useState } from "react";
import { HomeScreen } from "../home/HomeScreen";
import { type Household, loadHousehold } from "./household";
import { NoHouseholdScreen } from "./NoHouseholdScreen";
import { OwnRecipeScreen } from "../recipes/OwnRecipeScreen";
import { RecipeScreen } from "../recipes/RecipeScreen";
import { RecipesScreen } from "../recipes/RecipesScreen";

// shortcut: four addresses and links that load the page need no router, add one when a screen must keep its state between them.
const [, isRecipes, recipeId] = /^(vara-recept)(?:\/(nytt|[\da-f-]{36}))?$/.exec(location.pathname.slice(import.meta.env.BASE_URL.length)) ?? [];
const recipesUrl = `${import.meta.env.BASE_URL}vara-recept`;

export function SignedIn() {
  const [household, setHousehold] = useState<Household>({ kind: "loading" });
  useEffect(() => void loadHousehold().then(setHousehold), []);
  if (household.kind === "none") return <NoHouseholdScreen accountId={household.accountId} />;
  // The form does not stay in the history, so back from the recipe leads to the list.
  if (recipeId === "nytt") return <OwnRecipeScreen onSaved={(id) => location.replace(`${recipesUrl}/${id}`)} onBack={() => location.replace(recipesUrl)} />;
  if (recipeId) return <RecipeScreen id={recipeId} />;
  return isRecipes ? <RecipesScreen /> : <HomeScreen household={household} />;
}
