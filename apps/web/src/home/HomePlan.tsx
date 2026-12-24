import { homeTexts } from "./home.texts";
import type { PlanChoices } from "./use-plan";
import { WeekChoices } from "./WeekChoices";

/** The choices, or why they are not shown. */
export function HomePlan({ plan, problem, change }: PlanChoices) {
  return (
    <>
      {plan ? <WeekChoices plan={plan} onChange={change} /> : !problem && <p>{homeTexts.loadingPlan}</p>}
      {problem && <p role="alert">{homeTexts.problems[problem]}</p>}
    </>
  );
}
