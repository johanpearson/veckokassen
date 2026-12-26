import { shopGroups, type ShoppingItem, type StoreWithPrices } from "@veckokassen/domain";
import { type ReactNode, useRef } from "react";
import { AtHomeItems } from "./AtHomeItems";
import type { ItemToBuy } from "./by-place";
import type { Mark } from "./checked-items";
import { shoppingTexts } from "./shopping.texts";
import { ShoppingRow } from "./ShoppingRow";

interface ShoppingItemsProps {
  toBuy: readonly ItemToBuy[];
  /** Whose prices to show. */
  store: StoreWithPrices | undefined;
  atHome: readonly ShoppingItem[];
  onChange: (mark: Omit<Mark, "week">) => void;
  /** What the person needs to know about the list. */
  children: ReactNode;
}

export function ShoppingItems({ toBuy, store, atHome, onChange, children }: ShoppingItemsProps) {
  const moved = useRef<string>(undefined);
  /** The pressed button disappears, so the focus follows the item to its new place. */
  const buttonRef = ({ name }: ShoppingItem) => (button: HTMLButtonElement | null) => {
    if (!button || moved.current !== name) return;
    moved.current = undefined;
    button.focus({ preventScroll: true });
  };
  const move = (item: ShoppingItem, isAtHome: boolean) => {
    moved.current = item.name;
    onChange(isAtHome ? { item: item.name, quantity: shoppingTexts.quantity(item), isAtHome } : { item: item.name });
  };
  return (
    <>
      <div className="basket">
        <output>{shoppingTexts.inBasket(toBuy)}</output>
        <span className="support">{shoppingTexts.shared}</span>
      </div>
      <div className="shopping">
        {children}
        {shopGroups
          .map((group) => ({ group, inGroup: toBuy.filter(({ item }) => item.group === group) }))
          .filter(({ inGroup }) => inGroup.length > 0)
          .map(({ group, inGroup }) => (
            <section key={group}>
              <h2>{shoppingTexts.groups[group]}</h2>
              <ul>
                {inGroup.map(({ item, isChecked }) => (
                  <ShoppingRow
                    key={item.name}
                    item={item}
                    store={store}
                    isChecked={isChecked}
                    buttonRef={buttonRef}
                    onCheck={(isNowChecked) => onChange({ item: item.name, quantity: isNowChecked ? shoppingTexts.quantity(item) : undefined })}
                    onHaveIt={() => move(item, true)}
                  />
                ))}
              </ul>
            </section>
          ))}
        <AtHomeItems items={atHome} buttonRef={buttonRef} onPutBack={(item) => move(item, false)} />
      </div>
    </>
  );
}
