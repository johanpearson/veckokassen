import type { WeekPlan } from "../week/week-plan";
import { Chip } from "../components/Chip";
import { ChipRow } from "../components/ChipRow";
import { Group } from "../design/Group";
import { BudgetField } from "./BudgetField";
import { DearerWeekend } from "./DearerWeekend";
import { planTexts } from "./plan.texts";

type PricePlan = Pick<WeekPlan, "priceLevel" | "budget" | "dearerWeekend">;

interface PriceChoiceProps {
  plan: PricePlan;
  onChange: (change: Partial<PricePlan>) => void;
}

const levels = ["budget", "cheapest", "any"] as const;

/** What the week may cost. */
export function PriceChoice({ plan: { priceLevel, budget, dearerWeekend }, onChange }: PriceChoiceProps) {
  return (
    <Group title={planTexts.price} look="form-card">
      <div className="small-chips">
        <ChipRow label={planTexts.price}>
          {levels.map((level) => (
            <Chip key={level} isChosen={priceLevel === level} onPress={() => onChange({ priceLevel: level })}>
              {planTexts.priceLevels[level]}
            </Chip>
          ))}
        </ChipRow>
      </div>
      {/* Starts again when somebody else in the household has changed it. */}
      {priceLevel === "budget" && <BudgetField key={budget} budget={budget} onChange={(kronor) => onChange({ budget: kronor })} />}
      {priceLevel !== "any" && <DearerWeekend isAllowed={dearerWeekend} onChange={(isAllowed) => onChange({ dearerWeekend: isAllowed })} />}
    </Group>
  );
}
