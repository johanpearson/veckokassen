import { useMemo } from "react";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { shoppingTexts } from "../shopping/shopping.texts";
import { budgetTexts } from "./budget.texts";
import { CheaperSwaps } from "./CheaperSwaps";
import type { Swapping } from "./swap-in";
import { swappedOut } from "./swapped-out";
import type { Week } from "./use-week";
import { budgetOf } from "./week-budget";

interface BudgetNoticeProps {
  week: Week;
  /** Also those that the household leaves out. */
  recipes: readonly AnyRecipe[];
  swapping: Swapping;
}

function useBudget({ week, recipes }: Pick<BudgetNoticeProps, "week" | "recipes">) {
  const { plan, recipeIds, dishes, lastWeekIds, exclusions, atHome } = week;
  // As text, so that it is the same until something is swapped.
  const swapped = swappedOut(week).join();
  return useMemo(
    () => (plan?.priceLevel === "budget" && recipeIds.length > 0 ? budgetOf({ week: { plan, recipeIds, dishes, lastWeekIds, exclusions, atHome }, recipes, swappedOut: swapped.split(",") }) : undefined),
    [plan, recipeIds, dishes, lastWeekIds, exclusions, atHome, recipes, swapped],
  );
}

/** What the week costs, for a household with a budget. When it is too much, also what would lower it. */
export function BudgetNotice({ week, recipes, swapping }: BudgetNoticeProps) {
  const budget = useBudget({ week, recipes });
  if (!budget || !week.plan) return null;
  const missing = budget.withoutPrice > 0 && <p>{shoppingTexts.withoutPrice(budget)}</p>;
  if (budget.left >= 0) {
    return (
      <div className="budget">
        <p>{budgetTexts.within(budget)}</p>
        {missing}
      </div>
    );
  }
  return (
    <section className="budget">
      <h2>{budgetTexts.over(budget)}</h2>
      <p>{budgetTexts.sum(budget, week.plan.budget)}</p>
      {missing}
      <CheaperSwaps swaps={budget.swaps} swapping={swapping} />
    </section>
  );
}
