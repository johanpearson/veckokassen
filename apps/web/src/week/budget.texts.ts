import { kronorText, priceText } from "../recipes/price.texts";
import type { CheaperRecipe, WeekBudget } from "./week-budget";

/** Most prices are estimates. */
const over = ({ left }: Pick<WeekBudget, "left">) => `Ca ${kronorText(-left)} över budget`;

/** Starts with a space, since it is only there when it says something. */
const besides = ({ beside }: Pick<WeekBudget, "beside">) => (beside > 0 ? ` Helgens rätt står för ${priceText(beside)}, som inte räknas mot budgeten.` : "");

export const budgetTexts = {
  over,
  sum: ({ kronor, beside }: WeekBudget, budget: number) => `Med hela förpackningar landar veckan på ${priceText(kronor)}.${besides({ beside })} Budgeten är ${kronorText(budget)}.`,
  within: ({ kronor, left, beside }: WeekBudget) => `Veckan kostar ${priceText(kronor)}.${besides({ beside })} Det är ${priceText(left)} kvar av budgeten.`,
  left: ({ left, beside }: Pick<WeekBudget, "left" | "beside">) => {
    const sum = left < 0 ? over({ left }) : `Ca ${kronorText(left)} kvar av budgeten`;
    return beside > 0 ? `${sum}.${besides({ beside })}` : sum;
  },
  swaps: "Byten som sänker mest",
  swap: ({ from, to }: CheaperRecipe) => `${from.title} till ${to.title}`,
  lowers: ({ kronor }: CheaperRecipe) => `sänker med ${priceText(kronor)}`,
  noSwaps: "Vi hittar inga byten som sänker summan.",
};
