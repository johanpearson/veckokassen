import { storesTexts } from "./stores.texts";

/** Primat asks for this wherever something from them is shown, see docs/sources/primat.md. */
export const Attribution = () => (
  <a className="source" href="https://primat.nu" target="_blank" rel="noreferrer">
    {storesTexts.attribution}
  </a>
);
