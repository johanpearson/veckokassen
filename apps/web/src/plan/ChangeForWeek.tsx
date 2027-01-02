import { useState } from "react";
import { Surface } from "../components/Surface";
import { mostDinners, planLeft, plansWeekend } from "../week/plan-left";
import type { LoadedPlan, WeekPlan } from "../week/week-plan";
import { planTexts } from "./plan.texts";
import { UseUpForm } from "./UseUpForm";
import { WeekChoices } from "./WeekChoices";

interface ChangeForWeekProps {
  plan: LoadedPlan;
  /** The first day that can still be planned, 1 is Monday. */
  firstDay: number;
  onChange: (change: Partial<WeekPlan>) => void;
}

const isAsUsual = (plan: LoadedPlan) => JSON.stringify({ ...plan, ...plan.usual }) === JSON.stringify(plan);

/** The choices for a week in short, until the person wants to change them. */
export function ChangeForWeek({ plan, firstDay, onChange }: ChangeForWeekProps) {
  const [isChanging, setIsChanging] = useState(false);
  const week = { firstDay, dishes: plan.dishes };
  const left = planLeft(plan, week);
  const fewer = planTexts.fewer({ plan, left, firstDay });
  return (
    <div className="week-choices">
      <div className="week-choices-heading">
        <h2>{isAsUsual(plan) ? planTexts.asUsual : planTexts.notAsUsual}</h2>
        <button type="button" className="text-button" onClick={() => setIsChanging(!isChanging)}>
          {isChanging ? planTexts.done : planTexts.change}
        </button>
      </div>
      {isChanging ? (
        <WeekChoices plan={plan} mostDinners={mostDinners(week)} hasWeekend={plansWeekend(left.dinners, week)} onChange={onChange} />
      ) : (
        <Surface look="milk" className="form-card">
          <ul className="plan-summary">
            {planTexts.summaryRows(left).map((row) => (
              <li key={row}>{row}</li>
            ))}
          </ul>
          {fewer && <p className="support">{fewer}</p>}
        </Surface>
      )}
      <UseUpForm wares={plan.useUp} onChange={onChange} />
      <p className="support">{planTexts.onlyThisWeek}</p>
    </div>
  );
}
