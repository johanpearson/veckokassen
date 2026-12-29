import { type RefObject, useMemo } from "react";
import "../components/Surface.css";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { EaseButton } from "./EaseButton";
import { easingTexts } from "./easing.texts";
import { limitsFor } from "./suggestion-for";
import { swappedOut } from "./swapped-out";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";
import { planUrl } from "./week-url";

interface TooFewProps {
  /** When the suggestions were made. */
  count: number;
  /** Also those that the household leaves out. */
  recipes: readonly AnyRecipe[];
  week: Week;
  easingRef: RefObject<boolean>;
}

/** Counted again and not remembered, since a recipe can have been swapped or changed after the suggestions were made. */
function useLimits({ recipes, week }: Pick<TooFewProps, "recipes" | "week">) {
  const { plan, exclusions } = week;
  // As text, so that it is the same until something is swapped.
  const swapped = swappedOut(week).join();
  return useMemo(
    () => plan && limitsFor({ week: { plan, exclusions, recipeIds: [], dishes: [], recentWeeks: [] }, recipes, swappedOut: swapped.split(",") }),
    [plan, exclusions, recipes, swapped],
  );
}

/** Why there are so few suggestions, and what the household can do about it. */
export function TooFew({ count: countBefore, recipes, week, easingRef }: TooFewProps) {
  const { count, easing } = useLimits({ recipes, week }) ?? { count: countBefore };
  const hasAllergies = week.exclusions !== undefined && week.exclusions.allergies.length > 0;
  return (
    <div className="surface-milk few">
      <p>{count === 0 ? weekTexts.noWeek : weekTexts.few(count)}</p>
      {swappedOut(week).length > 0 && <p>{weekTexts.withoutSwapped}</p>}
      {easing ? (
        <>
          <p>{easingTexts.explanation(easing, hasAllergies)}</p>
          <EaseButton eased={easing.eased} week={week} easingRef={easingRef} />
        </>
      ) : (
        hasAllergies && <p>{easingTexts.onlyAllergies}</p>
      )}
      <a className="text-button" href={planUrl}>
        {weekTexts.changeChoices}
      </a>
    </div>
  );
}
