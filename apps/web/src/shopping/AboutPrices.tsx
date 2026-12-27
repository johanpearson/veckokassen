import type { FetchedList } from "./phone-list";
import { shoppingTexts } from "./shopping.texts";
import { Sources } from "./Sources";

interface AboutPricesProps {
  hasEstimates: boolean;
  hasPrimat: boolean;
  list: FetchedList | undefined;
}

/** What "ca" means, and where the rest is from. */
export const AboutPrices = ({ hasEstimates, ...sources }: AboutPricesProps) => (
  <footer className="about-prices support">
    {hasEstimates && <p>{shoppingTexts.isEstimated}</p>}
    <Sources {...sources} />
  </footer>
);
