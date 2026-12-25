import { useLayoutEffect, useRef, useState } from "react";
import { recall, remember, restoreScroll } from "../navigation/memory";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { ChooseList } from "./ChooseList";
import type { Swapping } from "./swap-in";
import type { Week } from "./use-week";
import { restsIn } from "./week-rests";
import { weekTexts } from "./week.texts";

interface SuggestedListProps {
  recipes: readonly SavedRecipe[];
  suggestedIds: readonly string[];
  week: Week;
  swapping: Swapping;
}

/** The suggestions, and below them every other recipe if the person asks for it. */
export function SuggestedList({ recipes, suggestedIds, week, swapping }: SuggestedListProps) {
  const [showsAll, setShowsAll] = useState(() => recall<{ showsAll: boolean }>().showsAll);
  const more = useRef<HTMLDivElement>(null);
  useLayoutEffect(restoreScroll, []);

  const showAll = () => {
    remember({ showsAll: true });
    setShowsAll(true);
    // The pressed button disappears.
    more.current?.focus({ preventScroll: true });
  };
  // Someone else in the household can have added others.
  const ids = [...new Set([...suggestedIds, ...(week.recipeIds ?? [])])];
  const shown = ids.flatMap((id) => recipes.find((recipe) => recipe.id === id) ?? []);
  return (
    <>
      <ChooseList recipes={shown} week={week} swapping={swapping} rests={restsIn(week, shown)} />
      <div ref={more} className="more-recipes" tabIndex={-1}>
        {showsAll ? (
          <>
            <h2>{weekTexts.moreRecipes}</h2>
            <ChooseList recipes={recipes.filter((recipe) => !shown.includes(recipe))} week={week} />
          </>
        ) : (
          <button type="button" className="text-button" onClick={showAll}>
            {weekTexts.showAll}
          </button>
        )}
      </div>
    </>
  );
}
