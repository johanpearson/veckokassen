import type { StoreCost } from "@veckokassen/domain";
import { budgetTexts } from "../week/budget.texts";
import { shoppingTexts } from "./shopping.texts";
import type { Sum } from "./SumSheet";

/** How certain the prices are, and why the list costs more than its recipes. */
const aboutPrices = (cost: StoreCost) => [cost.corrected > 0 && shoppingTexts.isCorrected, cost.fetched > 0 && shoppingTexts.fetched(cost), shoppingTexts.whyMore(cost)].filter(Boolean).join(" ");

/** What the sum does not say itself. */
export function AboutSum({ cost, budgetLeft }: Pick<Sum, "cost" | "budgetLeft">) {
  const about = aboutPrices(cost);
  return (
    <>
      {budgetLeft !== undefined && <p>{budgetTexts.left({ left: budgetLeft })}</p>}
      {cost.withoutPrice > 0 && <p>{shoppingTexts.withoutPrice(cost)}</p>}
      {about && <p>{about}</p>}
    </>
  );
}
