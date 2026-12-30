import type { LatestChange } from "../design/latest-change";
import type { ListRow } from "./list-rows";

export interface LatestOnList extends LatestChange {
  /** The keys of the rows that are in the basket, at home or taken off the list, so that they are not left to buy. */
  readonly gone?: string | readonly string[];
}

/** Someone else can have put the wares back, or the change was refused. Then there is nothing to undo. */
export function ifStillTrue<Latest extends Pick<LatestOnList, "gone">>(latest: Latest | undefined, toBuy: readonly ListRow[]) {
  const gone = [latest?.gone ?? []].flat();
  const isBack = (key: string) => toBuy.some((row) => !row.isChecked && row.key === key);
  return gone.length > 0 && gone.every(isBack) ? undefined : latest;
}
