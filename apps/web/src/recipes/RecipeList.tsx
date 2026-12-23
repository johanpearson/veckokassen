import { useState } from "react";
import { matching, type RecipeFilter } from "./recipe-filter";
import { RecipeCard } from "./RecipeCard";
import { recipesTexts } from "./recipes.texts";
import type { SavedRecipe } from "./saved-recipes";

export function RecipeList({ recipes }: { recipes: readonly SavedRecipe[] }) {
  const [tab, setTab] = useState<RecipeFilter["tab"]>("all");
  const [query, setQuery] = useState("");
  const shown = matching(recipes, { tab, query });
  const isTabEmpty = matching(recipes, { tab, query: "" }).length === 0;

  return (
    <>
      <div className="tabs">
        {(["all", "web", "own"] as const).map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {recipesTexts.tabs[name]}
          </button>
        ))}
      </div>
      <div className="content recipe-list">
        {recipes.length > 0 && (
          <input type="search" aria-label={recipesTexts.search} placeholder={recipesTexts.search} value={query} onChange={({ target }) => setQuery(target.value)} />
        )}
        {shown.length === 0 && <p>{isTabEmpty ? recipesTexts.empty[tab] : recipesTexts.noMatch}</p>}
        <ul>
          {shown.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </ul>
      </div>
    </>
  );
}
