import type { ShoppingItem } from "@veckokassen/domain";
import type { LatestChange } from "../design/Latest";

export interface LatestOnList extends LatestChange {
  /** The ware that the household has at home. */
  readonly atHome?: string;
}

/** Someone else can have put the ware back, or the change was refused. Then there is nothing to undo. */
export const ifStillTrue = (latest: LatestOnList | undefined, atHome: readonly ShoppingItem[]) => (!latest?.atHome || atHome.some(({ name }) => name === latest.atHome) ? latest : undefined);
