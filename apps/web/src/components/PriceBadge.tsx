import type { StorePurchase } from "@veckokassen/domain";
import { Badge } from "./Badge";
import { badgeOf } from "./price-badges";

/** How we know a price, when the number does not say it. */
export function PriceBadge({ kind }: Pick<StorePurchase, "kind">) {
  const badge = badgeOf({ kind });
  return badge && <Badge tone={badge.tone}>{badge.text}</Badge>;
}
