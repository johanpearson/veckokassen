import type { ChildAge } from "@veckokassen/domain";
import { Surface } from "../components/Surface";
import { Stepper } from "../design/Stepper";
import type { WeekPlan } from "../week/week-plan";
import { ChildAges } from "./ChildAges";
import { planTexts } from "./plan.texts";
import { HowOften } from "./HowOften";
import { PriceChoice } from "./PriceChoice";
import { StyleWishes } from "./StyleWishes";

interface WeekChoicesProps {
  plan: WeekPlan;
  /** No more dinners than this. */
  daysLeft: number;
  onChange: (change: Partial<WeekPlan>) => void;
}

/** The last child goes first. */
const withCount = (children: readonly ChildAge[], count: number): readonly ChildAge[] => (count > children.length ? [...children, "child_1_3"] : children.slice(0, count));

// The database has the same limits, see supabase/migrations/20261231120000_usual_choices.sql, the wishes in 20270114100000_nutrition_wishes.sql, atLeast in 20270117100000_at_least.sql and dearerWeekend in 20270120100000_dearer_weekend.sql.
export function WeekChoices({ plan, daysLeft, onChange }: WeekChoicesProps) {
  const { adults, children, dinners, lunchboxes } = plan;
  return (
    <>
      <Surface look="milk" className="rows-card">
        <Stepper label={planTexts.adults} value={adults} min={1} max={12} onChange={(count) => onChange({ adults: count })} />
        <Stepper label={planTexts.children} value={children.length} min={0} max={12} onChange={(count) => onChange({ children: withCount(children, count) })} />
        <ChildAges ages={children} onChange={(ages) => onChange({ children: ages })} />
        <Stepper label={planTexts.dinners} value={Math.min(dinners, daysLeft)} min={1} max={daysLeft} onChange={(count) => onChange({ dinners: count })} />
        <Stepper label={planTexts.lunchboxes} value={lunchboxes} min={0} max={12} onChange={(count) => onChange({ lunchboxes: count })} />
      </Surface>
      <HowOften frequencies={plan} onChange={onChange} />
      <StyleWishes wishes={plan} onChange={onChange} />
      <PriceChoice plan={plan} onChange={onChange} />
    </>
  );
}
