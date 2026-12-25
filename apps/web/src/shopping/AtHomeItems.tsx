import type { ShoppingItem } from "@veckokassen/domain";
import type { RefCallback } from "react";
import { shoppingTexts } from "./shopping.texts";

interface AtHomeItemsProps {
  items: readonly ShoppingItem[];
  buttonRef: (item: ShoppingItem) => RefCallback<HTMLButtonElement>;
  onPutBack: (item: ShoppingItem) => void;
}

export function AtHomeItems({ items, buttonRef, onPutBack }: AtHomeItemsProps) {
  if (items.length === 0) return null;
  return (
    <section className="at-home" aria-labelledby="at-home">
      <h2 id="at-home">{shoppingTexts.atHomeGroup}</h2>
      <ul>
        {items.map((item) => (
          <li key={item.name}>
            <span>
              {item.name} {shoppingTexts.quantity(item)}
            </span>
            <button ref={buttonRef(item)} type="button" className="text-button" aria-label={shoppingTexts.putBackFor(item)} onClick={() => onPutBack(item)}>
              {shoppingTexts.putBack}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
