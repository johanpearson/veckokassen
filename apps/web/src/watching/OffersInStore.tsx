import { useId } from "react";
import { Badge } from "../components/Badge";
import type { StoreOffers } from "./store-offers";
import { watchedTexts } from "./watched.texts";
import { watchedUrl } from "./watched-url";

/** What the household watches and can get cheaper there. */
export function OffersInStore({ store, offers }: StoreOffers) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{watchedTexts.onOfferIn(store)}</h2>
      <ul className="surface-milk watched-offers">
        {offers.map((offer) => (
          <li key={offer.ware}>
            <a href={watchedUrl}>
              <span>
                <strong>{watchedTexts.wareName(offer)}</strong> <span className="support">{watchedTexts.product(offer)}</span>
              </span>{" "}
              <Badge tone="terracotta">{watchedTexts.price(offer)}</Badge>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
