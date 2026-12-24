import type { Cost } from "@veckokassen/domain";
import { shoppingTexts } from "./shopping.texts";

/** Why the list costs more than its recipes. */
export function AboutPrices({ cost }: { cost: Cost }) {
  if (cost.toBuy === 0) return null;
  return (
    <footer className="bottom-bar support">
      <strong>{shoppingTexts.about}</strong> {shoppingTexts.whyMore(cost)}
    </footer>
  );
}
