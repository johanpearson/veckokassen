import type { Cost } from "@veckokassen/domain";
import { kronorText } from "../recipes/price.texts";
import type { Week } from "../week/use-week";
import { weekUrl } from "../week/week-url";
import { shoppingTexts } from "./shopping.texts";

export function ShoppingTop({ week, cost }: { week: Week; cost: Cost }) {
  return (
    <header className="shopping-top">
      <div>
        <h1>{shoppingTexts.title}</h1>
        <a href={weekUrl(week.name)}>{shoppingTexts.recipes}</a>
      </div>
      {cost.toBuy === 0 ? (
        <p className="shopping-week">{shoppingTexts.week(week)}</p>
      ) : (
        <>
          <p className="shopping-total">
            <strong>{kronorText(cost.toBuy)}</strong> <span>{shoppingTexts.estimatedFor(week)}</span>
          </p>
          {cost.withoutPrice > 0 && <p className="without-price">{shoppingTexts.withoutPrice(cost)}</p>}
        </>
      )}
    </header>
  );
}
