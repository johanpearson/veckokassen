import { shopGroups } from "@veckokassen/domain";
import type { ReactNode } from "react";
import type { Checked } from "./checked-items";
import type { FetchedList } from "./phone-list";
import { shoppingTexts } from "./shopping.texts";
import { ShoppingRow } from "./ShoppingRow";

interface ShoppingItemsProps {
  list: FetchedList;
  checked: Checked;
  /** Without a quantity, the item is not checked any more. */
  onChange: (item: string, quantity: string | undefined) => void;
  /** What the person needs to know about the list. */
  children: ReactNode;
}

export function ShoppingItems({ list, checked, onChange, children }: ShoppingItemsProps) {
  const items = list.items.map((item) => ({ item, isChecked: checked[item.name] === shoppingTexts.quantity(item) }));
  return (
    <>
      <div className="basket">
        <output>{shoppingTexts.inBasket(items)}</output>
        <span className="support">{shoppingTexts.shared}</span>
      </div>
      <div className="shopping">
        {children}
        {shopGroups
          .map((group) => ({ group, inGroup: items.filter(({ item }) => item.group === group) }))
          .filter(({ inGroup }) => inGroup.length > 0)
          .map(({ group, inGroup }) => (
            <section key={group}>
              <h2>{shoppingTexts.groups[group]}</h2>
              <ul>
                {inGroup.map(({ item, isChecked }) => (
                  <ShoppingRow key={item.name} item={item} isChecked={isChecked} onChange={(isNowChecked) => onChange(item.name, isNowChecked ? shoppingTexts.quantity(item) : undefined)} />
                ))}
              </ul>
            </section>
          ))}
      </div>
    </>
  );
}
