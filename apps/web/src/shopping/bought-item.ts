import type { ListRow } from "./list-rows";
import type { ListStore } from "./list-stores";
import { isOnMat, rowPurchase } from "./on-list";
import { dayOf } from "./own-item";

/** What the list showed when a row was ticked off, as the database has it. */
export interface BoughtItem {
  readonly item: string;
  readonly bought_on: string;
  readonly chain: string | null;
  readonly store_id: string | null;
  /** null when the row had no price, as on the other lists than Mat. */
  readonly kronor: number | null;
  readonly is_estimated: boolean;
}

/** Made at the press, since it can be sent on a later day and at other prices. */
export function boughtNow(row: ListRow, store: ListStore | undefined): BoughtItem {
  const price = rowPurchase(row, store);
  const shown = isOnMat(row) ? store : undefined;
  return { item: row.item.name, bought_on: dayOf(new Date()), chain: shown?.chain ?? null, store_id: shown?.storeId ?? null, kronor: price?.kronor ?? null, is_estimated: price?.kind === "estimated" };
}
