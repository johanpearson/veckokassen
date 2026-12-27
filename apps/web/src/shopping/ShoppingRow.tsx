import { purchaseIn, type ShoppingItem, type StorePurchase, type StoreWithPrices } from "@veckokassen/domain";
import type { RefCallback } from "react";
import { icons } from "../home/icons";
import type { ItemToBuy } from "./by-place";
import { shoppingTexts } from "./shopping.texts";

export interface RowActions {
  readonly boxRef: (item: ShoppingItem) => RefCallback<HTMLElement>;
  readonly buttonRef: (item: ShoppingItem) => RefCallback<HTMLElement>;
  readonly onCheck: (item: ShoppingItem, isNowChecked: boolean) => void;
  readonly onMore: (row: ItemToBuy) => void;
}

interface ShoppingRowProps extends RowActions {
  row: ItemToBuy;
  store: StoreWithPrices | undefined;
}

/** Yellow is for what is left to find in the shop. */
const labelOf = ({ kind }: StorePurchase, isChecked: boolean) => (isChecked && kind === "offer" ? undefined : shoppingTexts.labels[kind]);

export function ShoppingRow({ row, store, boxRef, buttonRef, onCheck, onMore }: ShoppingRowProps) {
  const { item, isChecked } = row;
  const purchase = purchaseIn(item, store);
  const label = purchase && labelOf(purchase, isChecked);
  const about = purchase?.kind === "offer" ? shoppingTexts.offer(purchase) : item.quantities.length === 0 && shoppingTexts.noAmount;
  const quantity = shoppingTexts.quantityToBuy(item, purchase);
  return (
    <li>
      <label>
        <input ref={boxRef(item)} type="checkbox" checked={isChecked} onChange={(event) => onCheck(item, event.target.checked)} />
        <svg viewBox="0 0 20 20" width="16" aria-hidden="true">
          <path d="M4 10.5L8.5 15L16 6" />
        </svg>
        <span>
          {item.name} {quantity}
        </span>
        {purchase && (
          <strong>
            {" "}
            {label && (
              <>
                <em className={purchase.kind}>{label}</em>{" "}
              </>
            )}
            {shoppingTexts.price(purchase)}
          </strong>
        )}
        {about && <small> {about}</small>}
      </label>
      <button ref={buttonRef(item)} type="button" className="more-button" aria-label={shoppingTexts.moreFor(item, quantity)} aria-haspopup="dialog" onClick={() => onMore(row)}>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={icons.more} />
        </svg>
      </button>
    </li>
  );
}
