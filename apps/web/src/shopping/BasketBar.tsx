import type { ReactNode } from "react";
import type { ItemToBuy } from "./by-place";
import { shoppingTexts } from "./shopping.texts";

export interface BasketBarProps {
  toBuy: readonly ItemToBuy[];
  /** Without the week, only what the household has written is known. */
  isKnown: boolean;
  children?: ReactNode;
}

/** How many that are in the basket. */
export const BasketBar = ({ toBuy, isKnown, children }: BasketBarProps) => (
  <div className="basket">
    {(isKnown || toBuy.length > 0) && <output>{shoppingTexts.inBasket(toBuy)}</output>}
    {children}
  </div>
);
