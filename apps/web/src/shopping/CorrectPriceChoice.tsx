import { waresUrl } from "../stores/stores-url";
import { shoppingTexts } from "./shopping.texts";

interface CorrectPriceChoiceProps {
  /** Otherwise the right product has to be chosen first. */
  canCorrect: boolean;
  hasPrice: boolean;
  onCorrect: () => void;
}

export const CorrectPriceChoice = ({ canCorrect, hasPrice, onCorrect }: CorrectPriceChoiceProps) =>
  canCorrect ? (
    <button type="button" className="two-lines" onClick={onCorrect}>
      {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.writePrice}</span>
    </button>
  ) : (
    <a className="two-lines" href={waresUrl}>
      {shoppingTexts.correctPrice} <span className="support">{shoppingTexts.chooseProduct(hasPrice)}</span>
    </a>
  );
