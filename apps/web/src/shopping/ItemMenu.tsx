import { purchaseIn } from "@veckokassen/domain";
import { useEffect, useRef } from "react";
import { Sheet } from "../design/Sheet";
import { waresUrl } from "../stores/stores-url";
import { correctableWare } from "./correctable-ware";
import type { ListRow } from "./list-rows";
import type { ListStore } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";

interface ItemMenuProps {
  row: ListRow;
  /** The one that the list is for, or all when none is suggested. */
  stores: readonly ListStore[];
  /** Whose packages the row shows. */
  store: ListStore | undefined;
  onHaveIt: () => void;
  onCorrect: () => void;
  onRemove: () => void;
  onClose: () => void;
}

/** What can be done with a ware on the list. */
export function ItemMenu({ row, stores, store, onHaveIt, onCorrect, onRemove, onClose }: ItemMenuProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => sheet.current?.showModal(), []);
  const { item, recipe } = row;
  const purchase = purchaseIn(item, store);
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
        <li>
          <button type="button" className="two-lines" onClick={closeAnd(onHaveIt)}>
            {shoppingTexts.haveIt} <span className="support">{shoppingTexts.aboutHaveIt}</span>
          </button>
        </li>
        {hasPriceToCorrect && (
          <li>
            {stores.some((each) => correctableWare(item, each)) ? (
              <button type="button" className="two-lines" onClick={closeAnd(onCorrect)}>
                {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.writePrice}</span>
              </button>
            ) : (
              <a className="two-lines" href={waresUrl}>
                {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.chooseProduct(purchase !== undefined)}</span>
              </a>
            )}
          </li>
        )}
        <li>
          <button type="button" className="two-lines" onClick={closeAnd(onRemove)}>
            {shoppingTexts.remove} <span className="support">{shoppingTexts.aboutRemove}</span>
          </button>
        </li>
      </ul>
    </Sheet>
  );
}
