import { shopGroups, type StoreWithPrices } from "@veckokassen/domain";
import { useState } from "react";
import { GroupChips } from "./GroupChips";
import type { ListRow } from "./list-rows";
import { shoppingTexts } from "./shopping.texts";
import { type RowActions, ShoppingRow } from "./ShoppingRow";

interface ItemGroupsProps {
  toBuy: readonly ListRow[];
  /** The keys of those that were ticked off just now, and are still in their place. */
  settling: readonly string[];
  /** Whose prices to show. */
  store: StoreWithPrices | undefined;
  actions: RowActions;
}

/** What is left to buy in the order of the shop, and then what is in the basket. */
export function ItemGroups({ toBuy, settling, store, actions }: ItemGroupsProps) {
  // Here, so that it is still open when the basket has been empty.
  const [isOpen, setIsOpen] = useState(false);
  const isInBasket = ({ isChecked, key }: ListRow) => isChecked && !settling.includes(key);
  const inBasket = toBuy.filter(isInBasket);
  const left = shopGroups
    .map((group) => ({ group, rows: toBuy.filter((row) => !isInBasket(row) && row.item.group === group) }))
    .filter(({ rows }) => rows.length > 0);
  const listOf = (rows: readonly ListRow[]) => (
    <ul>
      {rows.map((row) => (
        <ShoppingRow key={row.key} row={row} store={store} {...actions} />
      ))}
    </ul>
  );
  return (
    <>
      <GroupChips groups={left.map(({ group }) => group)} />
      {left.map(({ group, rows }) => (
        <section key={group} aria-labelledby={`group-${group}`}>
          <h2 id={`group-${group}`} tabIndex={-1}>
            {shoppingTexts.groups[group]}
          </h2>
          {listOf(rows)}
        </section>
      ))}
      {inBasket.length > 0 && (
        <section aria-labelledby="group-basket">
          <details className="folded" open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
            <summary>
              <h2 id="group-basket">{shoppingTexts.inBasketGroup}</h2> <span>{inBasket.length}</span>
            </summary>
            {listOf(inBasket)}
          </details>
        </section>
      )}
    </>
  );
}
