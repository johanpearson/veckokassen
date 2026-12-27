import type { LatestChange } from "../design/Latest";
import type { ItemToBuy } from "./by-place";

export interface LatestOnList extends LatestChange {
  /** The ware that is at home or taken off the list, so that it is not left to buy. */
  readonly gone?: string;
}

/** Someone else can have put the ware back, or the change was refused. Then there is nothing to undo. Another part of the same ware can be in the basket. */
export const ifStillTrue = (latest: LatestOnList | undefined, toBuy: readonly ItemToBuy[]) => (toBuy.some(({ item, isChecked }) => !isChecked && item.name === latest?.gone) ? undefined : latest);
