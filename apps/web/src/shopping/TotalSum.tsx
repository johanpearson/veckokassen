import { Badge } from "../components/Badge";
import { kronorText } from "../recipes/price.texts";
import type { Sum } from "./SumSheet";
import { totalSumTexts } from "./total-sum.texts";

/** What the list costs, and what the household saves in the store. */
export const TotalSum = ({ cost, choice }: Pick<Sum, "cost" | "choice">) =>
  cost.toBuy > 0 && (
    <p className="shopping-total">
      <strong>{kronorText(cost.toBuy)}</strong> {choice?.saved && <Badge tone="sage">{totalSumTexts.saved(choice.saved, choice)}</Badge>}
    </p>
  );
