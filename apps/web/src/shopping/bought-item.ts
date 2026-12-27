import { purchaseIn } from "@veckokassen/domain";
import type { ListRow } from "./list-rows";
import type { ListStore } from "./list-stores";
import { dayOf } from "./own-item";

/** What the list showed when a row was ticked off, as the database has it. */
export interface BoughtItem {
  readonly item: string;
  readonly bought_on: string;
  readonly chain: string | null;
  readonly store_id: string | null;
  /** null when the row had no price. */
  readonly kronor: number | null;
  readonly is_estimated: boolean;
}

/** Made at the press, since it can be sent on a later day and at other prices. */
export function boughtNow({ item }: ListRow, store: ListStore | undefined): BoughtItem {
  const price = purchaseIn(item, store);
  return { item: item.name, bought_on: dayOf(new Date()), chain: store?.chain ?? null, store_id: store?.storeId ?? null, kronor: price?.kronor ?? null, is_estimated: price?.kind === "estimated" };
}
