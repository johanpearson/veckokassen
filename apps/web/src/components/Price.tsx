import type { StorePurchase } from "@veckokassen/domain";
import { Kronor } from "./Kronor";
import { badgeOf } from "./price-badges";
import { PriceBadge } from "./PriceBadge";
import "./Price.css";

interface PriceProps {
  kind: StorePurchase["kind"];
  kronor: number;
}

/** What something costs, and how we know it. */
export const Price = ({ kind, kronor }: PriceProps) => (
  <span className="price">
    {badgeOf({ kind }) && (
      <>
        <PriceBadge kind={kind} />{" "}
      </>
    )}
    <Kronor kind={kind} kronor={kronor} />
  </span>
);
