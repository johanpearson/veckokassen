import type { ShoppingItem } from "@veckokassen/domain";
import type { RefCallback } from "react";
import type { ItemToBuy } from "./by-place";
import { shoppingTexts } from "./shopping.texts";

interface ShoppingRowProps extends ItemToBuy {
  buttonRef: (item: ShoppingItem) => RefCallback<HTMLButtonElement>;
  onCheck: (isChecked: boolean) => void;
  onHaveIt: () => void;
}

export function ShoppingRow({ item, isChecked, buttonRef, onCheck, onHaveIt }: ShoppingRowProps) {
  const price = shoppingTexts.price(item);
  return (
    <li>
      <label>
        <input type="checkbox" checked={isChecked} onChange={(event) => onCheck(event.target.checked)} />
        <svg viewBox="0 0 20 20" width="16" aria-hidden="true">
          <path d="M4 10.5L8.5 15L16 6" />
        </svg>
        <span>
          {item.name} {shoppingTexts.quantity(item)}
        </span>
        {price && <strong> {price}</strong>}
      </label>
      <button ref={buttonRef(item)} type="button" className="text-button" aria-label={shoppingTexts.haveItFor(item)} onClick={onHaveIt}>
        {shoppingTexts.haveIt}
      </button>
    </li>
  );
}
