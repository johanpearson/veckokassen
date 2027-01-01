import type { StorePurchase } from "@veckokassen/domain";
import { kronorText, priceText } from "../recipes/price.texts";
import { Badge } from "./Badge";
import "./Price.css";

/** Only the number, which is in a badge when it is our estimate. */
export const Kronor = ({ kind, kronor }: Pick<StorePurchase, "kind" | "kronor">) => (
  <span className="kronor">{kind === "estimated" ? <Badge tone="ochre">{priceText(kronor)}</Badge> : <strong>{kronorText(kronor)}</strong>}</span>
);
