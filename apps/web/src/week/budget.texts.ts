import { kronorText, priceText } from "../recipes/price.texts";
import type { CheaperRecipe, WeekBudget } from "./week-budget";

/** Most prices are estimates. */
const over = ({ left }: Pick<WeekBudget, "left">) => `Ca ${kronorText(-left)} över budget`;

export const budgetTexts = {
  over,
  sum: ({ kronor }: WeekBudget, budget: number) => `Med hela förpackningar landar veckan på ${priceText(kronor)}. Budgeten är ${kronorText(budget)}.`,
  within: ({ kronor, left }: WeekBudget) => `Veckan kostar ${priceText(kronor)}. Det är ${priceText(left)} kvar av budgeten.`,
  left: ({ left }: Pick<WeekBudget, "left">) => (left < 0 ? over({ left }) : `Ca ${kronorText(left)} kvar av budgeten`),
  swaps: "Byten som sänker mest",
  swap: ({ from, to }: CheaperRecipe) => `${from.title} till ${to.title}`,
  lowers: ({ kronor }: CheaperRecipe) => `sänker med ${priceText(kronor)}`,
  noSwaps: "Vi hittar inga byten som sänker summan.",
};
