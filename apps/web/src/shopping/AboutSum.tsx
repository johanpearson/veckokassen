import type { StoreCost } from "@veckokassen/domain";
import { budgetTexts } from "../week/budget.texts";
import { hasUnevenSums } from "./has-uneven-sums";
import { shoppingTexts } from "./shopping.texts";
import type { Sum } from "./SumSheet";

/** How certain the prices are, and why the list costs more than its recipes. */
const whyThisSum = (cost: StoreCost) => [cost.corrected > 0 && shoppingTexts.isCorrected, cost.fetched > 0 && shoppingTexts.fetched(cost), shoppingTexts.whyMore(cost)].filter(Boolean).join(" ");

/** What the sum does not say itself. The comparison says what has no price for each store when that differs. */
export function AboutSum({ cost, budget, choice }: Sum) {
  const about = whyThisSum(cost);
  return (
    <>
      {budget && <p>{budgetTexts.left(budget)}</p>}
      {cost.withoutPrice > 0 && !(choice && hasUnevenSums(choice)) && <p>{shoppingTexts.withoutPrice(cost)}</p>}
      {about && <p>{about}</p>}
    </>
  );
}
