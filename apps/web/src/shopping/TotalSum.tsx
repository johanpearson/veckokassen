import { Badge } from "../components/Badge";
import { sumText } from "../recipes/price.texts";
import { shoppingTexts } from "./shopping.texts";
import type { Sum } from "./SumSheet";
import { totalSumTexts } from "./total-sum.texts";

/** What the list costs, and what the household saves in the store. */
export const TotalSum = ({ cost, choice }: Pick<Sum, "cost" | "choice">) =>
  cost.toBuy > 0 && (
    <>
      <p className="shopping-total">
        <strong>{sumText(cost)}</strong> {choice?.saved && <Badge tone="sage">{totalSumTexts.saved(choice.saved, choice)}</Badge>}
      </p>{" "}
      {cost.withoutPrice > 0 && <p className="support">{shoppingTexts.itemsWithoutPrice(cost)}</p>}
    </>
  );
