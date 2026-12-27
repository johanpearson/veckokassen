import { useHasStorePrices } from "../account/store-prices";
import { waresUrl } from "../stores/stores-url";
import { shoppingTexts } from "./shopping.texts";

interface CorrectPriceChoiceProps {
  /** Otherwise the right product has to be chosen first. */
  canCorrect: boolean;
  hasPrice: boolean;
  onCorrect: () => void;
}

export function CorrectPriceChoice({ canCorrect, hasPrice, onCorrect }: CorrectPriceChoiceProps) {
  const hasStorePrices = useHasStorePrices();
  if (canCorrect) {
    return (
      <li>
        <button type="button" className="two-lines" onClick={onCorrect}>
          {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.writePrice}</span>
        </button>
      </li>
    );
  }
  // Without the stores' prices there is no product to choose.
  return (
    hasStorePrices && (
      <li>
        <a className="two-lines" href={waresUrl}>
          {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.chooseProduct(hasPrice)}</span>
        </a>
      </li>
    )
  );
}
