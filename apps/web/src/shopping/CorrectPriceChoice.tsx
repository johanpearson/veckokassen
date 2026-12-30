import type { ShoppingItem } from "@veckokassen/domain";
import { useHasStorePrices } from "../account/store-prices";
import { correctableWare } from "./correctable-ware";
import type { PriceSource } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";

interface CorrectPriceChoiceProps {
  item: ShoppingItem;
  /** Where a price can be corrected, from listPrices. */
  sources: readonly PriceSource[];
  onCorrect: () => void;
  onChooseProduct: () => void;
}

/** Our own price can be replaced with what was paid, and the store's with that of the right product. */
export function CorrectPriceChoice({ item, sources, onCorrect, onChooseProduct }: CorrectPriceChoiceProps) {
  // There are no products without a store and its prices.
  const hasProducts = useHasStorePrices() && sources.some(({ chain }) => chain);
  return (
    <>
      {sources.some((each) => correctableWare(item, each)) && (
        <li>
          <button type="button" className="two-lines" onClick={onCorrect}>
            {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.writePrice}</span>
          </button>
        </li>
      )}
      {hasProducts && (
        <li>
          <button type="button" className="two-lines" onClick={onChooseProduct}>
            {shoppingTexts.chooseProduct} <span className="support">{shoppingTexts.aboutChooseProduct}</span>
          </button>
        </li>
      )}
    </>
  );
}
