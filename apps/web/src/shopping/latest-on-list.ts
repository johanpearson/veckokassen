import type { LatestChange } from "../design/latest-change";
import type { ListRow } from "./list-rows";

export interface LatestOnList extends LatestChange {
  /** The key of the row that is in the basket, at home or taken off the list, so that it is not left to buy. */
  readonly gone?: string;
}

/** Someone else can have put the ware back, or the change was refused. Then there is nothing to undo. */
export const ifStillTrue = <Latest extends Pick<LatestOnList, "gone">>(latest: Latest | undefined, toBuy: readonly ListRow[]) => (toBuy.some(({ key, isChecked }) => !isChecked && key === latest?.gone) ? undefined : latest);
