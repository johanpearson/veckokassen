import type { StorePurchase } from "@veckokassen/domain";
import { kronorText, priceText } from "../recipes/price.texts";
import { Badge } from "./Badge";
import "./Price.css";
import { priceTexts } from "./price.texts";

interface PriceProps {
  kind: StorePurchase["kind"];
  kronor: number;
}

/** What something costs, and how we know it. */
export const Price = ({ kind, kronor }: PriceProps) => (
  <span className="price">
    {kind === "offer" && (
      <>
        <Badge tone="terracotta">{priceTexts.offer}</Badge>{" "}
      </>
    )}
    {kind === "corrected" && (
      <>
        <Badge tone="mist">{priceTexts.corrected}</Badge>{" "}
      </>
    )}
    {kind === "estimated" ? <Badge tone="ochre">{priceText(kronor)}</Badge> : <strong>{kronorText(kronor)}</strong>}
  </span>
);
