import { fewestPromised } from "@veckokassen/domain";
import { type RefObject, useEffect, useRef } from "react";
import { BudgetNotice } from "./BudgetNotice";
import { MoreFromWeb } from "./MoreFromWeb";
import { SuggestAnother } from "./SuggestAnother";
import { SuggestedList } from "./SuggestedList";
import type { SuggestedRecipesProps } from "./SuggestedRecipes";
import { TooFew } from "./TooFew";
import { useSuggestion } from "./use-suggestion";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

interface SuggestionsProps extends Pick<SuggestedRecipesProps, "recipes" | "everyRecipe" | "reload"> {
  /** New ones can be made. */
  isReady: boolean;
  week: Week;
  /** The person has pressed the button that eases a choice, and new suggestions are on their way. */
  easingRef: RefObject<boolean>;
}

export function Suggestions({ recipes, everyRecipe, isReady, week, easingRef, reload }: SuggestionsProps) {
  const { suggestion, suggestAnother, addFound, latestSwap, swap, notice } = useSuggestion({ recipes: everyRecipe, week });
  const heading = useRef<HTMLHeadingElement>(null);
  // The pressed button disappeared with the old suggestions.
  useEffect(() => {
    if (easingRef.current) heading.current?.focus({ preventScroll: true });
    easingRef.current = false;
  }, [easingRef]);
  if (!suggestion) return null;
  const { count } = suggestion;
  const swapping = { isReady, latest: latestSwap, swap };
  return (
    <>
      <BudgetNotice week={week} recipes={everyRecipe} swapping={swapping} />
      <div className="suggestions-top">
        <h2 ref={heading} tabIndex={-1}>{weekTexts.suggestions}</h2>
        {count > 0 && <SuggestAnother isEmpty={week.recipeIds?.length === 0} isReady={isReady} onSuggest={suggestAnother} />}
      </div>
      <output className="another-notice">{notice}</output>
      {count < fewestPromised && <TooFew count={count} recipes={everyRecipe} week={week} easingRef={easingRef} />}
      <SuggestedList recipes={recipes} everyRecipe={everyRecipe} suggestion={suggestion} week={week} swapping={swapping}>
        <MoreFromWeb recipes={everyRecipe} week={week} isReady={isReady} reload={reload} onFound={addFound} />
      </SuggestedList>
      <output className="visually-hidden">{latestSwap && weekTexts.swapped(latestSwap)}</output>
    </>
  );
}
