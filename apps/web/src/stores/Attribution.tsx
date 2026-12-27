import { useHasStorePrices } from "../account/store-prices";
import { storesTexts } from "./stores.texts";

/** Primat asks for this wherever something from them is shown, see docs/sources/primat.md. Nothing from them is when the household only has our own estimates. */
export const Attribution = () =>
  useHasStorePrices() && (
    <a className="source" href="https://primat.nu" target="_blank" rel="noreferrer">
      {storesTexts.attribution}
    </a>
  );
