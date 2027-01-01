import type { Quantity } from "@veckokassen/domain";
import type { ListRow } from "./list-rows";

export type ItemInRow = Pick<ListRow, "item" | "own">;

const spoons = new Set(["krm", "tsk", "msk"]);

const toNextHalf = ({ amount, unit }: Quantity): Quantity => ({ amount: Math.ceil(Number((amount * 2).toFixed(6))) / 2, unit });

/** Nobody buys 1.35 teaspoons, so what the recipes need in spoons is kept apart from what to buy. What the household wrote is what they want to buy. */
export function inSpoons({ item, own }: ItemInRow) {
  const isSpoon = ({ unit }: Quantity) => own.length === 0 && spoons.has(unit);
  return { spoons: item.quantities.filter(isSpoon).map(toNextHalf), rest: item.quantities.filter((quantity) => !isSpoon(quantity)) };
}
