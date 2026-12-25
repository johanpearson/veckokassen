import type { ChildAge } from "@veckokassen/domain";
import { Stepper } from "../design/Stepper";
import type { WeekPlan } from "../week/week-plan";
import { ChildAges } from "./ChildAges";
import { homeTexts } from "./home.texts";
import { HowOften } from "./HowOften";
import { PriceChoice } from "./PriceChoice";
import { StyleWishes } from "./StyleWishes";

interface WeekChoicesProps {
  plan: WeekPlan;
  onChange: (change: Partial<WeekPlan>) => void;
}

/** The last child goes first. */
const withCount = (children: readonly ChildAge[], count: number): readonly ChildAge[] => (count > children.length ? [...children, "child_1_3"] : children.slice(0, count));

// The database has the same limits, see supabase/migrations/20261224140000_week_plans.sql and 20261225200000_lunchboxes.sql.
export function WeekChoices({ plan, onChange }: WeekChoicesProps) {
  const { adults, children, dinners, lunchboxes } = plan;
  return (
    <div>
      <Stepper label={homeTexts.adults} value={adults} min={1} max={12} onChange={(count) => onChange({ adults: count })} />
      <Stepper label={homeTexts.children} value={children.length} min={0} max={12} onChange={(count) => onChange({ children: withCount(children, count) })} />
      <ChildAges ages={children} onChange={(ages) => onChange({ children: ages })} />
      <Stepper label={homeTexts.dinners} value={dinners} min={1} max={7} onChange={(count) => onChange({ dinners: count })} />
      <Stepper label={homeTexts.lunchboxes} value={lunchboxes} min={0} max={12} onChange={(count) => onChange({ lunchboxes: count })} />
      <HowOften frequencies={plan} onChange={onChange} />
      <StyleWishes wishes={plan} onChange={onChange} />
      <PriceChoice plan={plan} onChange={onChange} />
    </div>
  );
}
