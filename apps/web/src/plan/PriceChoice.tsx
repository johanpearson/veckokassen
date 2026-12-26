import type { WeekPlan } from "../week/week-plan";
import { BudgetField } from "./BudgetField";
import { planTexts } from "./plan.texts";

type PricePlan = Pick<WeekPlan, "priceLevel" | "budget">;

interface PriceChoiceProps {
  plan: PricePlan;
  onChange: (change: Partial<PricePlan>) => void;
}

const levels = ["budget", "cheapest", "any"] as const;

/** What the week may cost. */
export function PriceChoice({ plan: { priceLevel, budget }, onChange }: PriceChoiceProps) {
  return (
    <fieldset className="tags price-choice">
      <legend>{planTexts.price}</legend>
      <div className="chips">
        {levels.map((level) => (
          <button key={level} type="button" aria-pressed={priceLevel === level} onClick={() => onChange({ priceLevel: level })}>
            {planTexts.priceLevels[level]}
          </button>
        ))}
      </div>
      {/* Starts again when somebody else in the household has changed it. */}
      {priceLevel === "budget" && <BudgetField key={budget} budget={budget} onChange={(kronor) => onChange({ budget: kronor })} />}
    </fieldset>
  );
}
