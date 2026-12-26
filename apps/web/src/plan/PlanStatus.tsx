import { planTexts } from "./plan.texts";
import type { PlanChoices } from "./use-plan";
import { WeekChoices } from "./WeekChoices";

/** The choices, or why they are not shown. */
export function PlanStatus({ plan, problem, change, daysLeft }: PlanChoices & { daysLeft: number }) {
  return (
    <>
      {plan ? <WeekChoices plan={plan} daysLeft={daysLeft} onChange={change} /> : !problem && <p>{planTexts.loadingPlan}</p>}
      {problem && <p role="alert">{planTexts.problems[problem]}</p>}
    </>
  );
}
