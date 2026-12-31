import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { recall, remember, restoreScroll } from "../navigation/memory";
import { NutritionSourceFor } from "../recipes/NutritionSourceFor";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { Attribution } from "../stores/Attribution";
import { ChooseList } from "./ChooseList";
import type { Suggestion } from "./suggestion-for";
import type { Swapping } from "./swap-in";
import type { Week } from "./use-week";
import { useWeekStore } from "./use-week-store";
import { restsIn } from "./week-rests";
import { weekTexts } from "./week.texts";

interface SuggestedListProps {
  recipes: readonly SavedRecipe[];
  /** Also those that the household leaves out. */
  everyRecipe: readonly SavedRecipe[];
  suggestion: Suggestion;
  week: Week;
  swapping: Swapping;
  /** Between the suggestions and the others. */
  children: ReactNode;
}

/** The suggestions, and below them every other recipe if the person asks for it. */
export function SuggestedList({ recipes, everyRecipe, suggestion, week, swapping, children }: SuggestedListProps) {
  const [showsAll, setShowsAll] = useState(() => recall<{ showsAll: boolean }>().showsAll);
  const store = useWeekStore({ week, recipes: everyRecipe, suggestion });
  const more = useRef<HTMLDivElement>(null);
  useLayoutEffect(restoreScroll, []);

  const showAll = () => {
    remember({ showsAll: true });
    setShowsAll(true);
    // The pressed button disappears.
    more.current?.focus({ preventScroll: true });
  };
  // Someone else in the household can have added others.
  const ids = [...new Set([...suggestion.recipeIds, ...(week.recipeIds ?? [])])];
  const shown = ids.flatMap((id) => recipes.find((recipe) => recipe.id === id) ?? []);
  return (
    <>
      <ChooseList recipes={shown} week={week} store={store} swapping={swapping} rests={restsIn(week, shown)} />
      {children}
      <div ref={more} className="more-recipes" tabIndex={-1}>
        {showsAll ? (
          <>
            <h2>{weekTexts.moreRecipes}</h2>
            <ChooseList recipes={recipes.filter((recipe) => !shown.includes(recipe))} week={week} store={store} />
          </>
        ) : (
          <button type="button" className="text-button" onClick={showAll}>
            {weekTexts.showAll}
          </button>
        )}
      </div>
      <NutritionSourceFor recipes={showsAll ? recipes : shown} />
      {store?.chain && (
        <div className="from-source">
          <Attribution />
        </div>
      )}
    </>
  );
}
