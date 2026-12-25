import type { NearbyStore } from "@veckokassen/price-sources";
import { useEffect, useRef, useState } from "react";
import { orAfter } from "../account/supabase";
import { askPrimat, type Problem } from "./ask-primat";
import { loadStores } from "./load-stores";
import { saveStore } from "./save-store";
import { keyOf, type Store } from "./store";

export type StoresStatus = Problem | "finding" | "notSaved" | "unreachable" | { readonly found: number };

/** The household's stores, and those near a place that they can add. A change shows at once, and is taken back if it was not saved. */
export function useStores() {
  const [stores, setStores] = useState<readonly Store[]>();
  const [status, setStatus] = useState<StoresStatus>();
  const last = useRef<Promise<unknown>>(Promise.resolve());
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

  const show = (store: Store) => setStores((all) => all?.map((other) => (keyOf(other) === keyOf(store) ? store : other)));
  const change = (store: Store, part: Partial<Store>) => {
    const changed = { ...store, ...part };
    show(changed);
    // In turn, or an older change could arrive after a newer one.
    last.current = last.current.then(async () => {
      const saved = await orAfter(15, undefined, saveStore(changed));
      if (saved?.error === null) return;
      setStatus("notSaved");
      show(store);
    });
  };
  return { stores, status, find, change };
}

/** Those that are chosen first. The others from an earlier place go away. */
function withNearby(all: readonly Store[], nearby: readonly NearbyStore[]): Store[] {
  const known = new Map(all.map((store) => [keyOf(store), store]));
  const near = new Map(nearby.map((store) => [keyOf(store), { isChosen: false, hasCard: false, ...known.get(keyOf(store)), ...store }]));
  const ours = all.filter(({ isChosen }) => isChosen).map((store) => near.get(keyOf(store)) ?? store);
  return [...ours, ...[...near.values()].filter(({ isChosen }) => !isChosen)];
}
