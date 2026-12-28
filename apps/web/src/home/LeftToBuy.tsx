import { ChevronRight } from "lucide-react";
import { kronorText } from "../recipes/price.texts";
import { showMat } from "../shopping/phone-list";
import { shoppingUrl } from "../week/week-url";
import { homeTexts } from "./home.texts";
import "./LeftToBuy.css";
import type { HomeWeek } from "./use-home-week";

/** What Mat costs and how much of it is left, and the way there. */
export const LeftToBuy = ({ week: { name, kronor, left } }: { week: HomeWeek }) => (
  <a className="surface-milk left-to-buy" href={shoppingUrl(name)} onClick={showMat}>
    {left.length > 0 && kronor > 0 && <strong>{kronorText(kronor)}</strong>} <span>{homeTexts.left(left)}</span>
    <ChevronRight aria-hidden="true" />
  </a>
);
