import type { ReactNode } from "react";
import type { ItemToBuy } from "./by-place";
import { shoppingTexts } from "./shopping.texts";

export interface BasketBarProps {
  toBuy: readonly ItemToBuy[];
  children?: ReactNode;
}

/** How many that are in the basket. Nothing when there is nothing to buy. */
export const BasketBar = ({ toBuy, children }: BasketBarProps) => (
  <div className="basket">
    <output>{toBuy.length > 0 && shoppingTexts.inBasket(toBuy)}</output>
    {children}
  </div>
);
