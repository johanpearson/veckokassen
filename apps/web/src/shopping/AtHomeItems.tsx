import type { RefCallback } from "react";
import type { ListRow } from "./list-rows";
import { shoppingTexts } from "./shopping.texts";

interface AtHomeItemsProps {
  rows: readonly ListRow[];
  buttonRef: (row: ListRow) => RefCallback<HTMLElement>;
  onPutBack: (row: ListRow) => void;
}

export function AtHomeItems({ rows, buttonRef, onPutBack }: AtHomeItemsProps) {
  if (rows.length === 0) return null;
  return (
    <section className="at-home" aria-labelledby="at-home">
      <h2 id="at-home">{shoppingTexts.atHomeGroup}</h2>
      <ul>
        {rows.map((row) => (
          <li key={row.key}>
            <span>
              {row.item.name} {shoppingTexts.rowQuantity(row)} <span className="support">{shoppingTexts.spoonText(row)}</span>
            </span>
            <button ref={buttonRef(row)} type="button" className="text-button" aria-label={shoppingTexts.putBackFor(row)} onClick={() => onPutBack(row)}>
              {shoppingTexts.putBack}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
