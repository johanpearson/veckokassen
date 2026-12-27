import { useCallback, useEffect, useRef, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import { loadOffers, type StoreOffers } from "./store-offers";
import { loadWatched, type WatchedWare } from "./watched-wares";

interface Loaded {
  readonly watched: readonly WatchedWare[];
  readonly offers: readonly StoreOffers[];
}

/** What the household watches, with its offers. */
export function useLoaded() {
  const [loaded, setLoaded] = useState<Loaded>();
  const [isUnreachable, setIsUnreachable] = useState(false);
  const turn = useRef(0);
  const load = useCallback(async () => {
    turn.current += 1;
    const mine = turn.current;
    const [watched, offers] = await Promise.all([loadWatched(), loadOffers()]);
    // The answer can be from before something that was saved meanwhile.
    if (mine !== turn.current) return;
    setIsUnreachable(!watched || !offers);
    if (watched && offers) setLoaded({ watched, offers });
  }, []);
  useEffect(() => whenShown(() => void load()), [load]);

  const during = async <T>(change: Promise<T>) => {
    turn.current += 1;
    const result = await change;
    await load();
    return result;
  };
  return { loaded, isUnreachable, load, during };
}
