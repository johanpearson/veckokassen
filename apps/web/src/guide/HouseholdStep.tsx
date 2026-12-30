import { RetryButton } from "../account/RetryButton";
import { Surface } from "../components/Surface";
import { Stepper } from "../design/Stepper";
import { EaterRows } from "../plan/EaterRows";
import { planTexts } from "../plan/plan.texts";
import { PlanStatus } from "../plan/PlanStatus";
import { usePlan } from "../plan/use-plan";
import { usualWeek } from "../week/week-plan";
import { guideTexts } from "./guide.texts";
import { StepFrame, type StepProps } from "./StepFrame";

const texts = guideTexts.household;

export function HouseholdStep(props: StepProps) {
  const { change, ...choices } = usePlan(usualWeek);
  return (
    <StepFrame {...props} title={texts.title} intro={texts.intro} next={guideTexts.next} problem={choices.plan ? undefined : planTexts.problems.unreachable}>
      <PlanStatus {...choices}>
        {(plan) => (
          <Surface look="milk" className="rows-card">
            <EaterRows eaters={plan} onChange={change} />
            <Stepper label={planTexts.dinners} value={plan.dinners} min={1} max={7} onChange={(dinners) => change({ dinners })} />
          </Surface>
        )}
      </PlanStatus>
      {choices.problem === "unreachable" && <RetryButton className="text-button" />}
      <p className="support">{texts.later}</p>
    </StepFrame>
  );
}
