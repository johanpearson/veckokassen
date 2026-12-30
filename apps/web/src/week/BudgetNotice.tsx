import "../components/Surface.css";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { shoppingTexts } from "../shopping/shopping.texts";
import { budgetTexts } from "./budget.texts";
import { CheaperSwaps } from "./CheaperSwaps";
import type { Swapping } from "./swap-in";
import { useBudget } from "./use-budget";
import type { Week } from "./use-week";

interface BudgetNoticeProps {
  week: Week;
  /** Also those that the household leaves out. */
  recipes: readonly AnyRecipe[];
  swapping: Swapping;
}

/** What the week costs, for a household with a budget. When it is too much, also what would lower it. */
export function BudgetNotice({ week, recipes, swapping }: BudgetNoticeProps) {
  const budget = useBudget({ week, recipes });
  if (!budget || !week.plan) return null;
  const missing = budget.withoutPrice > 0 && <p>{shoppingTexts.withoutPrice(budget)}</p>;
  if (budget.left >= 0) {
    return (
      <div className="surface-milk budget">
        <p>{budgetTexts.within(budget, week.plan.budget)}</p>
        {missing}
      </div>
    );
  }
  return (
    <section className="surface-milk budget">
      <h2>{budgetTexts.over(budget)}</h2>
      <p>{budgetTexts.sum(budget, week.plan.budget)}</p>
      {missing}
      <CheaperSwaps swaps={budget.swaps} swapping={swapping} />
    </section>
  );
}
