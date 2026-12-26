import type { StoreCost } from "@veckokassen/domain";
import { kronorText } from "../recipes/price.texts";
import { budgetTexts } from "../week/budget.texts";
import type { Week } from "../week/use-week";
import { shoppingTexts } from "./shopping.texts";

interface ShoppingSumProps {
  week: Week;
  cost: StoreCost;
  /** In kronor, when the household has a budget. It is for the whole week, also when the list no longer is. */
  budgetLeft: number | undefined;
  /** The prices are for a certain store. */
  hasStore: boolean;
}

export function ShoppingSum({ week, cost, budgetLeft: left, hasStore }: ShoppingSumProps) {
  return (
    <>
      {cost.toBuy === 0 ? (
        <p className="shopping-week">{shoppingTexts.week(week)}</p>
      ) : (
        <p className="shopping-total">
          <strong>{kronorText(cost.toBuy)}</strong> <span>
            <span>{hasStore ? shoppingTexts.estimatedIn({ cost }) : shoppingTexts.estimatedFor(week)}</span>
          </span>
        </p>
      )}
      {left !== undefined && <p className="budget-left">{left < 0 ? budgetTexts.over({ left }) : budgetTexts.left({ left })}</p>}
    </>
  );
}
