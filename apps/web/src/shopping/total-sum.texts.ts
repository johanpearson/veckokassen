import { kronorText, priceText } from "../recipes/price.texts";
import type { StoreChoice } from "./store-choice";

export const totalSumTexts = {
  /** With "ca" when some of the prices in the two sums are our own estimates. */
  saved: (kronor: number, { cost, others }: StoreChoice) => {
    const hasEstimates = [cost, others[0]?.cost].some((each) => each && each.estimated > 0);
    return `Ni sparar ${hasEstimates ? priceText(kronor) : kronorText(kronor)}`;
  },
};
