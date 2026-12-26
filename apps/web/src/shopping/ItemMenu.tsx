import { purchaseIn, type ShoppingItem } from "@veckokassen/domain";
import { useEffect, useRef } from "react";
import { Sheet } from "../design/Sheet";
import { waresUrl } from "../stores/stores-url";
import { correctableWare } from "./correctable-ware";
import type { ListStore } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";

interface ItemMenuProps {
  item: ShoppingItem;
  /** The one that the list is for, or all when none is suggested. */
  stores: readonly ListStore[];
  /** Whose packages the row shows. */
  store: ListStore | undefined;
  onHaveIt: () => void;
  onCorrect: () => void;
  onClose: () => void;
}

/** What can be done with a ware on the list. */
export function ItemMenu({ item, stores, store, onHaveIt, onCorrect, onClose }: ItemMenuProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => sheet.current?.showModal(), []);
  const purchase = purchaseIn(item, store);
  const closeAnd = (work: () => void) => () => {
    // First, so that the focus is back on the list.
    sheet.current?.close();
    work();
  };
  return (
    <Sheet ref={sheet} title={shoppingTexts.itemTitle(item, shoppingTexts.quantityToBuy(item, purchase))} onClose={onClose}>
      <ul>
        <li>
          <button type="button" className="two-lines" onClick={closeAnd(onHaveIt)}>
            {shoppingTexts.haveIt} <span className="support">{shoppingTexts.aboutHaveIt}</span>
          </button>
        </li>
        {/* A pinch of salt has no price. */}
        {stores.length > 0 && item.quantities.length > 0 && (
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
      </ul>
    </Sheet>
  );
}
