import { useHasStorePrices } from "../account/store-prices";
import { watchedTexts } from "./watched.texts";

/** In the menu of a ware on the list. Nothing without the stores' prices, since nobody would know when it is on offer. */
export const WatchChoice = ({ onWatch }: { onWatch: () => void }) =>
  useHasStorePrices() && (
    <li>
      <button type="button" className="two-lines" onClick={onWatch}>
        {watchedTexts.watchPrice} <span className="support">{watchedTexts.aboutWatchPrice}</span>
      </button>
    </li>
  );
