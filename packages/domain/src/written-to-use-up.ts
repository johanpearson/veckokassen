import type { WareToUseUp } from "./ware-to-use-up.ts";

/** As it is saved, "2.5 dl grädde", see wareToUseUp. The ware is last, so that a phone with an older app can find most of them. */
export const writtenToUseUp = ({ name, quantity }: WareToUseUp) => (quantity ? `${quantity.amount} ${quantity.unit} ${name}` : name);
