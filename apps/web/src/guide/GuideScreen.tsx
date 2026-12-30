import { ExclusionsStep } from "./ExclusionsStep";
import type { GuideStep } from "./guide";
import { HouseholdStep } from "./HouseholdStep";
import { RecipesStep } from "./RecipesStep";
import type { StepProps } from "./StepFrame";
import { StoresStep } from "./StoresStep";
import { SummaryStep } from "./SummaryStep";

const screens: Readonly<Record<GuideStep, (props: StepProps) => React.ReactNode>> = {
  household: HouseholdStep,
  exclusions: ExclusionsStep,
  recipes: RecipesStep,
  stores: StoresStep,
  summary: SummaryStep,
};

/** Shown instead of the app to someone who has just started a household. */
export function GuideScreen(props: StepProps) {
  const Step = screens[props.step];
  return <Step {...props} />;
}
