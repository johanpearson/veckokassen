import type { StoreChoice } from "./store-choice";

/** When the sums lack the price of more wares in some store than in another. */
export const hasUnevenSums = ({ cost, others }: StoreChoice) => others.some((other) => other.cost.withoutPrice !== cost.withoutPrice);
