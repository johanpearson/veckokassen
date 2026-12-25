import type { Cost, ShoppingItem } from "@veckokassen/domain";
import { shoppingTexts } from "./shopping.texts";

interface AboutPricesProps {
  cost: Cost;
  atHome: readonly ShoppingItem[];
}

/** Why the list costs more than its recipes, and what is not in the sum. */
export function AboutPrices({ cost, atHome }: AboutPricesProps) {
  if (cost.toBuy === 0 && atHome.length === 0) return null;
  return (
    <footer className="bottom-bar support">
      {cost.toBuy > 0 && (
        <>
          <strong>{shoppingTexts.about}</strong> {shoppingTexts.whyMore(cost)}{" "}
        </>
      )}
      {atHome.length > 0 && shoppingTexts.atHome(atHome)}
    </footer>
  );
}
