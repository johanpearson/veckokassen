import type { Weeks } from "../week/WeekSwitch";
import { AllergyPicker } from "./AllergyPicker";
import { DislikeForm } from "./DislikeForm";
import { ExcludedInWeeks } from "./ExcludedInWeeks";
import { exclusionsTexts } from "./exclusions.texts";
import type { ExclusionChoices } from "./use-exclusions";

/** What the household leaves out. The same in every week. */
export function ExcludeChoices({ exclusions, problem, change, ...weeks }: ExclusionChoices & Weeks) {
  const isAnythingExcluded = exclusions && exclusions.allergies.length + exclusions.dislikes.length > 0;
  return (
    <>
      {exclusions ? (
        <details className="exclusions">
          <summary>
            {exclusionsTexts.title}
            <span className="support">{exclusionsTexts.summary(exclusions)}</span>
          </summary>
          <AllergyPicker allergies={exclusions.allergies} onChange={change} />
          <DislikeForm dislikes={exclusions.dislikes} onChange={change} />
        </details>
      ) : (
        !problem && <p>{exclusionsTexts.loading}</p>
      )}
      {problem && <p role="alert">{exclusionsTexts.problems[problem]}</p>}
      {isAnythingExcluded && <ExcludedInWeeks exclusions={exclusions} {...weeks} />}
    </>
  );
}
