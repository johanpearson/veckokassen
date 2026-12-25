import type { Cost } from "@veckokassen/domain";
import { kronorText } from "../recipes/price.texts";
import { budgetTexts } from "../week/budget.texts";
import type { Week } from "../week/use-week";
import { weekUrl } from "../week/week-url";
import { shoppingTexts } from "./shopping.texts";

interface ShoppingTopProps {
  week: Week;
  cost: Cost;
  /** In kronor, when the household has one. */
  budget: number | undefined;
}

export function ShoppingTop({ week, cost, budget }: ShoppingTopProps) {
  const left = budget && budget - cost.toBuy;
  return (
    <header className="shopping-top">
      <div>
        <h1>{shoppingTexts.title}</h1>
        <a href={weekUrl(week.name)}>{shoppingTexts.recipes}</a>
      </div>
      {cost.toBuy === 0 ? (
        <p className="shopping-week">{shoppingTexts.week(week)}</p>
      ) : (
        <p className="shopping-total">
          <strong>{kronorText(cost.toBuy)}</strong> <span>{shoppingTexts.estimatedFor(week)}</span>
        </p>
      )}
      {left !== undefined && <p className="budget-left">{left < 0 ? budgetTexts.over({ left }) : budgetTexts.left({ left })}</p>}
      {cost.withoutPrice > 0 && <p className="without-price">{shoppingTexts.withoutPrice(cost)}</p>}
    </header>
  );
}
