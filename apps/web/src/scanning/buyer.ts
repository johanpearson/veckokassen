import type { LatestOnList } from "../shopping/latest-on-list";
import type { NewPlace } from "../shopping/list-changes";
import type { ListRow } from "../shopping/list-rows";
import type { ListStore } from "../shopping/list-stores";
import { rowPurchase } from "../shopping/on-list";
import type { ScannedRow } from "./after-read";
import { scanTexts } from "./scan.texts";

export interface Buying {
  /** Whose prices the list shows. */
  store: ListStore | undefined;
  onMove: (row: ListRow, place: NewPlace, store: ListStore | undefined) => void;
  onLatest: (latest: LatestOnList | undefined) => void;
}
interface Bought extends Pick<ScannedRow, "code" | "row"> {
  /** Where the row goes back to if it is the wrong ware. */
  readonly before: NewPlace;
}

/** Puts a scanned row in the basket, and says so with a way to put the code right. */
export const buyer =
  ({ store, onMove, onLatest }: Buying, onWrong: (bought: Pick<Bought, "code">) => void) =>
  ({ code, row, before }: Bought) => {
    const wasInBasket = row.isChecked;
    if (!wasInBasket) onMove(row, "basket", store);
    const putRight = () => {
      if (!wasInBasket) onMove(row, before, store);
      onLatest(undefined);
      onWrong({ code });
    };
    onLatest({ text: wasInBasket ? scanTexts.wasInBasket(row) : scanTexts.isInBasket(row, rowPurchase(row, store)), gone: row.key, undo: putRight, undoText: scanTexts.wrongWare });
  };
