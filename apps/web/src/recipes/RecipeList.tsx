import { useLayoutEffect, useState } from "react";
import { recall, remember, restoreScroll } from "../navigation/memory";
import { NutritionSourceFor } from "./NutritionSourceFor";
import { matching, type RecipeFilter } from "./recipe-filter";
import { ReceptApiLinkFor } from "./ReceptApiLinkFor";
import { RecipeCard } from "./RecipeCard";
import { recipesTexts } from "./recipes.texts";
import type { SavedRecipe } from "./saved-recipes";

export function RecipeList({ recipes }: { recipes: readonly SavedRecipe[] }) {
  const [filter, setFilter] = useState<RecipeFilter>(() => recall<{ filter: RecipeFilter }>().filter ?? { tab: "all", query: "" });
  useLayoutEffect(restoreScroll, []);
  const { tab, query } = filter;
  const shown = matching(recipes, filter);
  const isTabEmpty = matching(recipes, { tab, query: "" }).length === 0;

  const change = (changes: Partial<RecipeFilter>) => {
    const next = { ...filter, ...changes };
    setFilter(next);
    remember({ filter: next });
  };

  return (
    <>
      <div className="tabs">
        {(["all", "web", "own"] as const).map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => change({ tab: name })}>
            {recipesTexts.tabs[name]}
          </button>
        ))}
      </div>
      <div className="content recipe-list">
        {recipes.length > 0 && (
          <input type="search" aria-label={recipesTexts.search} placeholder={recipesTexts.search} value={query} onChange={({ target }) => change({ query: target.value })} />
        )}
        {shown.length === 0 && <p>{isTabEmpty ? recipesTexts.empty[tab] : recipesTexts.noMatch}</p>}
        <ul>
          {shown.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </ul>
        <NutritionSourceFor recipes={shown} />
        <ReceptApiLinkFor recipes={shown} />
      </div>
    </>
  );
}
