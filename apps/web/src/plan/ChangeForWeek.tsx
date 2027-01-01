import { useState } from "react";
import { Surface } from "../components/Surface";
import type { LoadedPlan, WeekPlan } from "../week/week-plan";
import { planTexts } from "./plan.texts";
import { UseUpForm } from "./UseUpForm";
import { WeekChoices } from "./WeekChoices";

interface ChangeForWeekProps {
  plan: LoadedPlan;
  daysLeft: number;
  onChange: (change: Partial<WeekPlan>) => void;
}

const isAsUsual = (plan: LoadedPlan) => JSON.stringify({ ...plan, ...plan.usual }) === JSON.stringify(plan);

/** The choices for a week in short, until the person wants to change them. */
export function ChangeForWeek({ plan, daysLeft, onChange }: ChangeForWeekProps) {
  const [isChanging, setIsChanging] = useState(false);
  return (
    <div className="week-choices">
      <div className="week-choices-heading">
        <h2>{isAsUsual(plan) ? planTexts.asUsual : planTexts.notAsUsual}</h2>
        <button type="button" className="text-button" onClick={() => setIsChanging(!isChanging)}>
          {isChanging ? planTexts.done : planTexts.change}
        </button>
      </div>
      {isChanging ? (
        <WeekChoices plan={plan} daysLeft={daysLeft} onChange={onChange} />
      ) : (
        <Surface look="milk" className="form-card">
          <ul className="plan-summary">
            {planTexts.summaryRows({ ...plan, dinners: Math.min(plan.dinners, daysLeft) }).map((row) => (
              <li key={row}>{row}</li>
            ))}
          </ul>
        </Surface>
      )}
      <UseUpForm wares={plan.useUp} onChange={onChange} />
      <p className="support">{planTexts.onlyThisWeek}</p>
    </div>
  );
}
