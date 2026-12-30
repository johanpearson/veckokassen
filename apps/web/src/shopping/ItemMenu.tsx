import { useEffect, useRef } from "react";
import { Sheet } from "../components/Sheet";
import { WatchChoice } from "../watching/WatchChoice";
import { CorrectPriceChoice } from "./CorrectPriceChoice";
import type { ListRow } from "./list-rows";
import type { PriceSource } from "./list-stores";
import { isOnMat, rowPurchase } from "./on-list";
import { shoppingTexts } from "./shopping.texts";

interface ItemMenuProps {
  row: ListRow;
  /** Where a price can be corrected, from listPrices. */
  sources: readonly PriceSource[];
  /** Whose packages the row shows. */
  store: PriceSource;
  onHaveIt: () => void;
  onCorrect: () => void;
  onChooseProduct: () => void;
  onWatch: () => void;
  onRemove: () => void;
  onClose: () => void;
}

/** What can be done with a ware on the list. */
export function ItemMenu({ row, sources, store, onHaveIt, onCorrect, onChooseProduct, onWatch, onRemove, onClose }: ItemMenuProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => sheet.current?.showModal(), []);
  const { item, recipe } = row;
  const purchase = rowPurchase(row, store);
  // A rough price is neither the store's nor one that can be corrected.
  const hasPrice = purchase !== undefined && !purchase.isRough;
  // A pinch of salt has no price, and the stores are only searched for what the recipes need.
  const canHavePrice = recipe ? item.quantities.length > 0 : hasPrice;
  const closeAnd = (work: () => void) => () => {
    // First, so that the focus is back on the list.
    sheet.current?.close();
    work();
  };
  return (
    <Sheet ref={sheet} title={shoppingTexts.itemTitle(item, shoppingTexts.rowQuantity(row, purchase))} onClose={onClose}>
      <ul>
        {isOnMat(row) && (
          <li>
            <button type="button" className="two-lines" onClick={closeAnd(onHaveIt)}>
              {shoppingTexts.haveIt} <span className="support">{shoppingTexts.aboutHaveIt}</span>
            </button>
          </li>
        )}
        {canHavePrice && <CorrectPriceChoice item={item} sources={sources} onCorrect={closeAnd(onCorrect)} onChooseProduct={closeAnd(onChooseProduct)} />}
        <WatchChoice onWatch={closeAnd(onWatch)} />
        <li>
          <button type="button" className="two-lines" onClick={closeAnd(onRemove)}>
            {shoppingTexts.remove} <span className="support">{shoppingTexts.aboutRemove}</span>
          </button>
        </li>
      </ul>
    </Sheet>
  );
}
