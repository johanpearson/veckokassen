import type { Weeks } from "../week/WeekSwitch";
import { ExcludedInWeeks } from "./ExcludedInWeeks";
import { exclusionsTexts } from "./exclusions.texts";
import type { ExclusionChoices } from "./use-exclusions";

/** What the person must know about what the household leaves out, on Hem and where it is chosen. */
export function ExclusionWarnings({ exclusions, problem, ...weeks }: Pick<ExclusionChoices, "exclusions" | "problem"> & Weeks) {
  const isAnythingExcluded = exclusions && exclusions.allergies.length + exclusions.dislikes.length > 0;
  return (
    <>
      {problem && <p role="alert">{exclusionsTexts.problems[problem]}</p>}
      {isAnythingExcluded && <ExcludedInWeeks exclusions={exclusions} {...weeks} />}
    </>
  );
}
