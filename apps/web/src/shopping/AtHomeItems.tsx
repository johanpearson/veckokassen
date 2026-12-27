import type { ShoppingItem } from "@veckokassen/domain";
import type { RefCallback } from "react";
import type { ListRow } from "./list-rows";
import { shoppingTexts } from "./shopping.texts";

interface AtHomeItemsProps {
  rows: readonly ListRow[];
  buttonRef: (item: ShoppingItem) => RefCallback<HTMLElement>;
  onPutBack: (row: ListRow) => void;
}

export function AtHomeItems({ rows, buttonRef, onPutBack }: AtHomeItemsProps) {
  if (rows.length === 0) return null;
  return (
    <section className="at-home" aria-labelledby="at-home">
      <h2 id="at-home">{shoppingTexts.atHomeGroup}</h2>
      <ul>
        {rows.map((row) => (
          <li key={row.item.name}>
            <span>
              {row.item.name} {shoppingTexts.rowQuantity(row)}
            </span>
            <button ref={buttonRef(row.item)} type="button" className="text-button" aria-label={shoppingTexts.putBackFor(row)} onClick={() => onPutBack(row)}>
              {shoppingTexts.putBack}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
