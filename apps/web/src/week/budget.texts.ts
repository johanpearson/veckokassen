import { kronorText, priceText } from "../recipes/price.texts";
import type { BudgetLeft } from "../shopping/budget-left";
import type { CheaperRecipe, WeekBudget } from "./week-budget";

type Spent = Pick<WeekBudget, "kronor" | "left" | "weekendKronor">;

/** Most prices are estimates. */
const over = ({ left }: Pick<BudgetLeft, "left">) => `Ca ${kronorText(-left)} över budget`;
const leftOf = ({ left }: BudgetLeft) => (left < 0 ? over({ left }) : `Ca ${kronorText(left)} kvar av budgeten`);

export const budgetTexts = {
  over,
  sum: ({ kronor, weekendKronor }: Spent, budget: number) => {
    const sum = `Med hela förpackningar landar veckan på ${priceText(kronor)}.`;
    return weekendKronor > 0 ? `${sum} Helgens rätt står för ${priceText(weekendKronor)}. Budgeten på ${kronorText(budget)} gäller resten.` : `${sum} Budgeten är ${kronorText(budget)}.`;
  },
  within: ({ kronor, left, weekendKronor }: Spent, budget: number) =>
    weekendKronor > 0
      ? `Veckan kostar ${priceText(kronor)}. Helgens rätt står för ${priceText(weekendKronor)}. Resten ryms i budgeten på ${kronorText(budget)}, och det är ${priceText(left)} kvar.`
      : `Veckan kostar ${priceText(kronor)}. Det är ${priceText(left)} kvar av budgeten.`,
  left: (budget: BudgetLeft) => (budget.weekendKronor > 0 ? `${leftOf(budget)}. Helgens rätt på ${priceText(budget.weekendKronor)} är inte inräknad.` : leftOf(budget)),
  swaps: "Byten som sänker mest",
  swap: ({ from, to }: CheaperRecipe) => `${from.title} till ${to.title}`,
  lowers: ({ kronor }: CheaperRecipe) => `sänker med ${priceText(kronor)}`,
  noSwaps: "Vi hittar inga byten som sänker summan.",
};
