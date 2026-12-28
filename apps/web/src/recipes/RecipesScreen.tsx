import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Toast } from "../components/Toast";
import { recall } from "../navigation/memory";
import { Tabs } from "../navigation/Tabs";
import { AddRecipe } from "./AddRecipe";
import { LoadedRecipes } from "./LoadedRecipes";
import { RecipeList } from "./RecipeList";
import { recipesTexts } from "./recipes.texts";
import "./RecipesScreen.css";
import { savedRecipes } from "./saved-recipes";
import type { Shared } from "./use-import";

interface RecipesScreenProps {
  /** A recipe from a link was saved just now. */
  isJustSaved: boolean;
  onShown: () => void;
}

export function RecipesScreen({ isJustSaved, onShown }: RecipesScreenProps) {
  const [isAdding, setIsAdding] = useState(() => recall<Shared>().shared !== undefined);
  const [latest, setLatest] = useState(isJustSaved ? { text: recipesTexts.saved } : undefined);
  useEffect(onShown, [onShown]);
  return (
    <div className="page">
      <header className="recipes-top">
        <h1>{recipesTexts.title}</h1>
        <button type="button" aria-label={recipesTexts.add} aria-haspopup="dialog" onClick={() => setIsAdding(true)}>
          <Plus size={24} aria-hidden="true" />
        </button>
      </header>
      <main>
        <LoadedRecipes list={savedRecipes}>{(recipes) => <RecipeList recipes={recipes} />}</LoadedRecipes>
      </main>
      {isAdding && <AddRecipe onClose={() => setIsAdding(false)} />}
      <Toast latest={latest} onClose={() => setLatest(undefined)} />
      <Tabs shown="recipes" />
    </div>
  );
}
