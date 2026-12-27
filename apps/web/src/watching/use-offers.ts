import { useEffect, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import { loadOffers, type StoreOffers } from "./store-offers";

/** None without a network, since a campaign that we can't check can have ended. */
export function useOffers(): readonly StoreOffers[] {
  const [offers, setOffers] = useState<readonly StoreOffers[]>([]);
  useEffect(() => whenShown(async () => setOffers((await loadOffers()) ?? [])), []);
  return offers;
}
