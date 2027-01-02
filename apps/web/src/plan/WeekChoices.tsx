import { Surface } from "../components/Surface";
import { Stepper } from "../design/Stepper";
import type { WeekPlan } from "../week/week-plan";
import { EaterRows } from "./EaterRows";
import { planTexts } from "./plan.texts";
import { HowOften } from "./HowOften";
import { PriceChoice } from "./PriceChoice";
import { StyleWishes } from "./StyleWishes";

interface WeekChoicesProps {
  plan: WeekPlan;
  mostDinners: number;
  hasWeekend?: boolean;
  onChange: (change: Partial<WeekPlan>) => void;
}

// The database has the same limits, see supabase/migrations/20261231120000_usual_choices.sql, the wishes in 20270114100000_nutrition_wishes.sql, atLeast in 20270117100000_at_least.sql and dearerWeekend in 20270120100000_dearer_weekend.sql.
export function WeekChoices({ plan, mostDinners, hasWeekend, onChange }: WeekChoicesProps) {
  const { dinners, lunchboxes } = plan;
  return (
    <>
      <Surface look="milk" className="rows-card">
        <EaterRows eaters={plan} onChange={onChange} />
        <Stepper label={planTexts.dinners} value={Math.min(dinners, mostDinners)} min={1} max={mostDinners} onChange={(count) => onChange({ dinners: count })} />
        <Stepper label={planTexts.lunchboxes} value={lunchboxes} min={0} max={12} onChange={(count) => onChange({ lunchboxes: count })} />
      </Surface>
      <HowOften frequencies={plan} onChange={onChange} />
      <StyleWishes wishes={plan} hasWeekend={hasWeekend} onChange={onChange} />
      <PriceChoice plan={plan} onChange={onChange} />
    </>
  );
}
