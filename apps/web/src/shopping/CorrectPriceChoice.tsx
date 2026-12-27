import type { ShoppingItem } from "@veckokassen/domain";
import { useHasStorePrices } from "../account/store-prices";
import { waresUrl } from "../stores/stores-url";
import { correctableWare } from "./correctable-ware";
import type { PriceSource } from "./list-stores";
import { shoppingTexts } from "./shopping.texts";

interface CorrectPriceChoiceProps {
  item: ShoppingItem;
  /** Where a price can be corrected, from listPrices. */
  sources: readonly PriceSource[];
  hasPrice: boolean;
  onCorrect: () => void;
}

export function CorrectPriceChoice({ item, sources, hasPrice, onCorrect }: CorrectPriceChoiceProps) {
  const hasStorePrices = useHasStorePrices();
  if (sources.some((each) => correctableWare(item, each))) {
    return (
      <li>
        <button type="button" className="two-lines" onClick={onCorrect}>
          {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.writePrice}</span>
        </button>
      </li>
    );
  }
  // The right product has to be chosen first. There is none without a store and its prices.
  const hasProducts = hasStorePrices && sources.some(({ chain }) => chain);
  return (
    hasProducts && (
      <li>
        <a className="two-lines" href={waresUrl}>
          {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.chooseProduct(hasPrice)}</span>
        </a>
      </li>
    )
  );
}
