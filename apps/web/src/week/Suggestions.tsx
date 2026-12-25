import type { AnyRecipe } from "../recipes/saved-recipes";
import { SuggestAnother } from "./SuggestAnother";
import { SuggestedList } from "./SuggestedList";
import { swappedOut } from "./swapped-out";
import { useSuggestion } from "./use-suggestion";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

interface SuggestionsProps {
  recipes: readonly AnyRecipe[];
  /** New ones can be made. */
  isReady: boolean;
  week: Week;
}

/** Fewer than this is less to choose from than the app promises. */
const few = 10;

export function Suggestions({ recipes, isReady, week }: SuggestionsProps) {
  const { suggestion, suggestAnother, latestSwap, swap } = useSuggestion({ recipes, week });
  if (!suggestion) return null;
  const { count, recipeIds } = suggestion;
  return (
    <>
      <div className="suggestions-top">
        <h2>{weekTexts.suggestions}</h2>
        {count > 0 && <SuggestAnother isEmpty={week.recipeIds?.length === 0} isReady={isReady} onSuggest={suggestAnother} />}
      </div>
      {count < few && (
        <div className="few">
          <p>{count === 0 ? weekTexts.noWeek : weekTexts.few(count)}</p>
          {swappedOut(week).length > 0 && <p>{weekTexts.withoutSwapped}</p>}
          <a className="text-button" href={import.meta.env.BASE_URL}>
            {weekTexts.changeChoices}
          </a>
        </div>
      )}
      <SuggestedList recipes={recipes} suggestedIds={recipeIds} week={week} swapping={{ isReady, latest: latestSwap, swap }} />
      <output className="visually-hidden">{latestSwap && weekTexts.swapped(latestSwap)}</output>
    </>
  );
}
