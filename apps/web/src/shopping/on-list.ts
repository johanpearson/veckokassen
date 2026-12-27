import { purchaseIn, type StoreWithPrices } from "@veckokassen/domain";
import type { ListRow } from "./list-rows";
import type { OwnItem } from "./own-item";

/** undefined is Mat. */
export const isOnList = (listId?: string) => (item: OwnItem) => (item.listId ?? undefined) === listId;

/** The other lists have no recipes, no prices and nothing that is at home. */
export const isOnMat = ({ own }: Pick<ListRow, "own">) => own.every(isOnList());

export const rowPurchase = (row: ListRow, store: StoreWithPrices | undefined) => (isOnMat(row) ? purchaseIn(row.item, store) : undefined);
