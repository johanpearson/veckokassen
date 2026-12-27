import { useId } from "react";
import type { StoreOffers } from "./store-offers";
import { watchedTexts } from "./watched.texts";
import { watchedUrl } from "./watched-url";

/** What the household watches and can get cheaper there. */
export function OffersInStore({ store, offers }: StoreOffers) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{watchedTexts.onOfferIn(store)}</h2>
      <ul className="watched-offers">
        {offers.map((offer) => (
          <li key={offer.ware}>
            <a href={watchedUrl}>
              <span>
                <strong>{watchedTexts.wareName(offer)}</strong> <span className="support">{watchedTexts.product(offer)}</span>
              </span>{" "}
              <span className="offer">{watchedTexts.price(offer)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
