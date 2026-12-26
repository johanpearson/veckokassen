import { shopGroups, type StoreWithPrices } from "@veckokassen/domain";
import type { ItemToBuy } from "./by-place";
import { shoppingTexts } from "./shopping.texts";
import { type RowActions, ShoppingRow } from "./ShoppingRow";

interface ItemGroupsProps {
  toBuy: readonly ItemToBuy[];
  /** Whose prices to show. */
  store: StoreWithPrices | undefined;
  actions: RowActions;
}

/** What is left to buy in the order of the shop, and then what is in the basket. */
export function ItemGroups({ toBuy, store, actions }: ItemGroupsProps) {
  const left = shopGroups.map((group) => ({ key: group, title: shoppingTexts.groups[group], rows: toBuy.filter(({ item, isChecked }) => !isChecked && item.group === group) }));
  const inBasket = { key: "basket", title: shoppingTexts.inBasketGroup, rows: toBuy.filter(({ isChecked }) => isChecked) };
  return [...left, inBasket]
    .filter(({ rows }) => rows.length > 0)
    .map(({ key, title, rows }) => (
      <section key={key} aria-labelledby={`group-${key}`}>
        <h2 id={`group-${key}`}>{title}</h2>
        <ul>
          {rows.map((row) => (
            <ShoppingRow key={row.item.name} row={row} store={store} {...actions} />
          ))}
        </ul>
      </section>
    ));
}
