import type { Weeks } from "../week/WeekSwitch";
import { AllergyPicker } from "./AllergyPicker";
import { DislikeForm } from "./DislikeForm";
import { ExclusionWarnings } from "./ExclusionWarnings";
import { exclusionsTexts } from "./exclusions.texts";
import type { ExclusionChoices } from "./use-exclusions";

/** What the household leaves out. The same in every week. */
export function ExcludeChoices({ exclusions, problem, change, ...weeks }: ExclusionChoices & Weeks) {
  return (
    <>
      {exclusions ? (
        <details className="folded">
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
      <ExclusionWarnings exclusions={exclusions} problem={problem} {...weeks} />
    </>
  );
}
