import type { LatestChange } from "../design/Latest";
import type { ListRow } from "./list-rows";

export interface LatestOnList extends LatestChange {
  /** The ware that the household has at home. */
  readonly atHome?: string;
  /** The ware that was taken off the list. */
  readonly removed?: string;
}

/** Someone else can have put the ware back, or the change was refused. Then there is nothing to undo. */
export function ifStillTrue(latest: LatestOnList | undefined, { toBuy, atHome }: { readonly toBuy: readonly ListRow[]; readonly atHome: readonly ListRow[] }) {
  const isGone = latest?.atHome !== undefined && !atHome.some(({ item }) => item.name === latest.atHome);
  const isBack = toBuy.some(({ item, isChecked }) => !isChecked && item.name === latest?.removed);
  return isGone || isBack ? undefined : latest;
}
