import type { ShoppingItem } from "@veckokassen/domain";
import { shoppingTexts } from "./shopping.texts";

interface ShoppingRowProps {
  item: ShoppingItem;
  isChecked: boolean;
  /** Without it, the row cannot be changed yet. */
  onChange: ((isChecked: boolean) => void) | undefined;
}

export function ShoppingRow({ item, isChecked, onChange }: ShoppingRowProps) {
  return (
    <li>
      <label>
        <input type="checkbox" checked={isChecked} disabled={!onChange} onChange={(event) => onChange?.(event.target.checked)} />
        <svg viewBox="0 0 20 20" width="16" aria-hidden="true">
          <path d="M4 10.5L8.5 15L16 6" />
        </svg>
        <span>
          {item.name} {shoppingTexts.quantity(item)}
        </span>
      </label>
    </li>
  );
}
