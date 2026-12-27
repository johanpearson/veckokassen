import { keyOf } from "../stores/store";
import { OffersInStore } from "./OffersInStore";
import type { StoreOffers } from "./store-offers";

/** On Hem. Nothing when nothing that the household watches is on offer. */
export const WatchedOffers = ({ offers }: { offers: readonly StoreOffers[] }) => offers.map((each) => <OffersInStore key={keyOf(each.store)} {...each} />);
