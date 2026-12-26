import { receptApiTexts } from "./receptapi.texts";

/** ReceptAPI asks for this wherever something from them is used, see docs/sources/receptapi.md. */
export const ReceptApiLink = () => (
  <div className="from-source">
    <a className="source" href="https://receptapi.se" target="_blank" rel="noreferrer">
      {receptApiTexts.attribution}
    </a>
  </div>
);
