import { useEffect, useRef } from "react";
import { Sheet } from "../design/Sheet";
import { watchedTexts } from "../watching/watched.texts";
import { CorrectPriceChoice } from "./CorrectPriceChoice";
import { correctableWare } from "./correctable-ware";
import type { ListRow } from "./list-rows";
import type { ListStore } from "./list-stores";
import { isOnMat, rowPurchase } from "./on-list";
import { shoppingTexts } from "./shopping.texts";

interface ItemMenuProps {
  row: ListRow;
  /** The one that the list is for, or all when none is suggested. */
  stores: readonly ListStore[];
  /** Whose packages the row shows. */
  store: ListStore | undefined;
  onHaveIt: () => void;
  onCorrect: () => void;
  onWatch: () => void;
  onRemove: () => void;
  onClose: () => void;
}

/** What can be done with a ware on the list. */
export function ItemMenu({ row, stores, store, onHaveIt, onCorrect, onWatch, onRemove, onClose }: ItemMenuProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => sheet.current?.showModal(), []);
  const { item, recipe } = row;
  const purchase = rowPurchase(row, store);
  // A pinch of salt has no price, and Koppla varorna only has what the recipes need.
  const canHavePrice = recipe ? item.quantities.length > 0 : purchase !== undefined;
  const hasPriceToCorrect = stores.length > 0 && canHavePrice;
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
        {hasPriceToCorrect && (
          <li>
            <CorrectPriceChoice canCorrect={stores.some((each) => correctableWare(item, each))} hasPrice={purchase !== undefined} onCorrect={closeAnd(onCorrect)} />
          </li>
        )}
        <li>
          <button type="button" className="two-lines" onClick={closeAnd(onWatch)}>
            {watchedTexts.watchPrice} <span className="support">{watchedTexts.aboutWatchPrice}</span>
          </button>
        </li>
        <li>
          <button type="button" className="two-lines" onClick={closeAnd(onRemove)}>
            {shoppingTexts.remove} <span className="support">{shoppingTexts.aboutRemove}</span>
          </button>
        </li>
      </ul>
    </Sheet>
  );
}
