import { kronorText } from "../recipes/price.texts";
import { showMat } from "../shopping/phone-list";
import { shoppingUrl } from "../week/week-url";
import { homeTexts } from "./home.texts";
import type { HomeWeek } from "./use-home-week";

/** What Mat costs and how much of it is left, and the way there. */
export const LeftToBuy = ({ week: { name, kronor, left } }: { week: HomeWeek }) => (
  <a className="left-to-buy" href={shoppingUrl(name)} onClick={showMat}>
    {left.length > 0 && kronor > 0 && <strong>{kronorText(kronor)}</strong>} <span>{homeTexts.left(left)}</span>
    <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
      <path d="M9 5l7 7-7 7" />
    </svg>
  </a>
);
