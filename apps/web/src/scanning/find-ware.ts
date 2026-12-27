import type { listRows, ListRow, Place } from "../shopping/list-rows";

export interface FoundWare {
  readonly ware: string;
  /** undefined when the ware is not on the list. */
  readonly row: ListRow | undefined;
  /** Where the row is when it is not in the basket. */
  readonly before: Place;
}

/** Which of the wares that a barcode can be for it is. What is left to buy goes first, and what is at home last. undefined for an unknown code. */
export function findWare(wares: readonly string[], { toBuy, atHome }: ReturnType<typeof listRows>): FoundWare | undefined {
  const isWanted = ({ item }: ListRow) => wares.includes(item.name);
  const onList = toBuy.filter(isWanted);
  const listed = onList.find(({ isChecked }) => !isChecked) ?? onList[0];
  const row = listed ?? atHome.find(isWanted);
  const ware = row?.item.name ?? wares[0];
  return ware === undefined ? undefined : { ware, row, before: row && !listed ? "home" : "list" };
}
