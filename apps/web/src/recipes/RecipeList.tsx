import { useLayoutEffect, useRef, useState } from "react";
import { Chip } from "../components/Chip";
import { ChipRow } from "../components/ChipRow";
import { recall, remember, restoreScroll } from "../navigation/memory";
import { NoMatch } from "./NoMatch";
import { NutritionSourceFor } from "./NutritionSourceFor";
import { countWithoutNutrition, matching, type RecipeFilter } from "./recipe-filter";
import "./RecipeList.css";
import { ReceptApiLinkFor } from "./ReceptApiLinkFor";
import { RecipeCard } from "./RecipeCard";
import { recipesTexts } from "./recipes.texts";
import type { SavedRecipe } from "./saved-recipes";
import { TraitFilter } from "./TraitFilter";

const noFilter: RecipeFilter = { tab: "all", query: "", traits: [] };

export function RecipeList({ recipes }: { recipes: readonly SavedRecipe[] }) {
  // What is remembered may be from a version of the app without all of it.
  const [filter, setFilter] = useState<RecipeFilter>(() => ({ ...noFilter, ...recall<{ filter: Partial<RecipeFilter> }>().filter }));
  const filters = useRef<HTMLDivElement>(null);
  useLayoutEffect(restoreScroll, []);
  const { tab, query, traits } = filter;
  const shown = matching(recipes, filter);
  const isTabEmpty = matching(recipes, { ...noFilter, tab }).length === 0;

  const change = (changes: Partial<RecipeFilter>) => {
    const next = { ...filter, ...changes };
    setFilter(next);
    remember({ filter: next });
  };
  const clearTraits = () => {
    // The pressed button disappears.
    filters.current?.querySelector<HTMLElement>(".chip-row:last-of-type [aria-pressed=true]")?.focus();
    change({ traits: [] });
  };

  return (
    <div className="content recipe-list">
      {recipes.length > 0 && <input type="search" aria-label={recipesTexts.search} placeholder={recipesTexts.search} value={query} onChange={({ target }) => change({ query: target.value })} />}
      <div ref={filters} className="recipe-filter small-chips">
        <ChipRow label={recipesTexts.filter}>
          {(["all", "web", "own"] as const).map((name) => (
            <Chip key={name} isChosen={tab === name} onPress={() => change({ tab: name })}>
              {recipesTexts.tabs[name]}
            </Chip>
          ))}
        </ChipRow>
        {recipes.length > 0 && <TraitFilter traits={traits} missing={countWithoutNutrition(recipes, filter)} onChange={(next) => change({ traits: next })} />}
      </div>
      {shown.length === 0 && (isTabEmpty ? <p>{recipesTexts.empty[tab]}</p> : <NoMatch hasQuery={query.trim() !== ""} isFromTraits={matching(recipes, { ...filter, traits: [] }).length > 0} onClearTraits={clearTraits} />)}
      <ul>
        {shown.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </ul>
      <NutritionSourceFor recipes={shown} isFiltered={recipes.length > 0 && traits.length > 0} />
      <ReceptApiLinkFor recipes={shown} />
    </div>
  );
}
