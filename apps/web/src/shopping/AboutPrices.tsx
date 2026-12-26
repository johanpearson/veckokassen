import type { ShoppingItem, StoreCost } from "@veckokassen/domain";
import { shoppingTexts } from "./shopping.texts";

interface AboutPricesProps {
  cost: StoreCost;
  atHome: readonly ShoppingItem[];
}

/** Where the prices are from, why the list costs more than its recipes, and what is not in the sum. */
export function AboutPrices({ cost, atHome }: AboutPricesProps) {
  if (cost.toBuy === 0 && atHome.length === 0) return null;
  const texts = [cost.corrected > 0 && shoppingTexts.isCorrected, cost.fetched > 0 && shoppingTexts.fetched(cost), cost.toBuy > 0 && shoppingTexts.whyMore(cost), atHome.length > 0 && shoppingTexts.atHome(atHome)];
  return (
    <footer className="about-prices support">
      {cost.estimated > 0 && (
        <>
          <strong>{shoppingTexts.about}</strong> {shoppingTexts.isEstimated}{" "}
        </>
      )}
      {texts.filter(Boolean).join(" ")}
    </footer>
  );
}
