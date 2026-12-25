import type { RefObject } from "react";
import { EaseButton } from "./EaseButton";
import { easingTexts } from "./easing.texts";
import type { Suggestion } from "./suggestion-for";
import { swappedOut } from "./swapped-out";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

interface TooFewProps {
  suggestion: Suggestion;
  week: Week;
  easingRef: RefObject<boolean>;
}

/** Why there are so few suggestions, and what the household can do about it. */
export function TooFew({ suggestion: { count, easing }, week, easingRef }: TooFewProps) {
  const hasAllergies = week.exclusions !== undefined && week.exclusions.allergies.length > 0;
  return (
    <div className="few">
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
      <a className="text-button" href={import.meta.env.BASE_URL}>
        {weekTexts.changeChoices}
      </a>
    </div>
  );
}
