import type { ReactNode } from "react";
import type { LoadedPlan } from "../week/week-plan";
import { planTexts } from "./plan.texts";
import type { PlanChoices } from "./use-plan";

interface PlanStatusProps extends Omit<PlanChoices, "change"> {
  children: (plan: LoadedPlan) => ReactNode;
}

/** The choices, or why they are not shown. */
export function PlanStatus({ plan, problem, children }: PlanStatusProps) {
  return (
    <>
      {plan ? children(plan) : !problem && <p>{planTexts.loadingPlan}</p>}
      {problem && <p role="alert">{planTexts.problems[problem]}</p>}
    </>
  );
}
