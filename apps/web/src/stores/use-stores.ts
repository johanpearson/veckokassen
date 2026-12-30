import type { NearbyStore } from "@veckokassen/price-sources";
import { useEffect, useState } from "react";
import { oneAtATime } from "../account/in-turn";
import { orAfter } from "../account/supabase";
import { askPrimat, type Problem } from "./ask-primat";
import { loadStores } from "./load-stores";
import { saveStore } from "./save-store";
import { keyOf, type Store } from "./store";

export type StoresStatus = Problem | "finding" | "notSaved" | "unreachable" | { readonly found: number };

const inTurn = oneAtATime();
/** When every change so far has been saved or lost. */
export const afterStoreChanges = () => inTurn(async () => undefined);

/** The household's stores, and those near a place that they can add. A change shows at once, and is taken back if it was not saved. */
export function useStores() {
  const [stores, setStores] = useState<readonly Store[]>();
  const [status, setStatus] = useState<StoresStatus>();
  useEffect(
    () =>
      void loadStores().then((loaded) => {
        if (loaded) setStores(loaded);
        else setStatus("unreachable");
      }),
    [],
  );

  const find = async (place: string) => {
    setStatus("finding");
    const { stores: nearby = [], problem } = await askPrimat({ place });
    setStatus(problem ?? { found: nearby.length });
    if (!problem) setStores((all = []) => withNearby(all, nearby));
  };

  const show = (store: Store, part: Partial<Store>) => setStores((all) => all?.map((other) => (keyOf(other) === keyOf(store) ? { ...other, ...part } : other)));
  const change = (store: Store, part: Partial<Store>) => {
    show(store, part);
    // In turn, or an older change could arrive after a newer one.
    void inTurn(async () => {
      const saved = await orAfter(15, undefined, saveStore(store, part));
      if (saved?.error === null) return;
      setStatus("notSaved");
      show(store, "hasCard" in part ? { hasCard: store.hasCard } : { isChosen: store.isChosen });
    });
  };
  return { stores, status, find, change };
}

/** Those that have something saved first. The others from an earlier place go away. */
function withNearby(all: readonly Store[], nearby: readonly NearbyStore[]): Store[] {
  const known = new Map(all.map((store) => [keyOf(store), store]));
  const near = new Map(nearby.map((store) => [keyOf(store), { isChosen: false, hasCard: false, pricesFetchedAt: null, ...known.get(keyOf(store)), ...store }]));
  const isOurs = ({ isChosen, hasCard }: Store) => isChosen || hasCard;
  const ours = all.filter(isOurs).map((store) => near.get(keyOf(store)) ?? store);
  return [...ours, ...[...near.values()].filter((store) => !isOurs(store))];
}
