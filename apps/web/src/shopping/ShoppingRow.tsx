import { purchaseIn, type ShoppingItem, type StoreWithPrices } from "@veckokassen/domain";
import type { RefCallback } from "react";
import type { ItemToBuy } from "./by-place";
import { shoppingTexts } from "./shopping.texts";

interface ShoppingRowProps extends ItemToBuy {
  store: StoreWithPrices | undefined;
  buttonRef: (item: ShoppingItem) => RefCallback<HTMLButtonElement>;
  onCheck: (isChecked: boolean) => void;
  onHaveIt: () => void;
}

export function ShoppingRow({ item, store, isChecked, buttonRef, onCheck, onHaveIt }: ShoppingRowProps) {
  const purchase = purchaseIn(item, store);
  const label = purchase && shoppingTexts.labels[purchase.kind];
  const about = purchase?.kind === "offer" ? shoppingTexts.offer(purchase) : item.quantities.length === 0 && shoppingTexts.noAmount;
  const quantity = shoppingTexts.quantityToBuy(item, purchase);
  return (
    <li>
      <label>
        <input type="checkbox" checked={isChecked} onChange={(event) => onCheck(event.target.checked)} />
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
      <button ref={buttonRef(item)} type="button" className="text-button" aria-label={shoppingTexts.haveItFor(item, quantity)} onClick={onHaveIt}>
        {shoppingTexts.haveIt}
      </button>
    </li>
  );
}
