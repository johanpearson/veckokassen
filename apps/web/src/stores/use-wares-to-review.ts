import { useEffect, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import { loadWares } from "./load-wares";
import { keyOf, type Store } from "./store";
import { tabOf } from "./tab-of";
import { linksIn, type StoreWithWares } from "./ware-links";

/** undefined until it is known. */
export type WareCount = number | "unreachable" | undefined;

/** How many wares in the chosen stores that are under Att granska. Loaded again after each saved change of the stores, and since the search goes on and others in the household also review. */
export function useWaresToReview(chosen: readonly Store[], saves: number): WareCount {
  const [loaded, setLoaded] = useState<readonly StoreWithWares[] | "unreachable">();
  useEffect(() => {
    let latest = 0;
    // shortcut: loads everything that Koppla varorna shows, since the app decides what is certain. Count in the database if the screen gets slow.
    const load = async () => {
      const asked = ++latest;
      const stores = await loadWares();
      if (asked === latest) setLoaded(stores ?? "unreachable");
    };
    const stop = whenShown(() => void load());
    return () => {
      latest = -1;
      stop();
    };
  }, [saves]);
  return typeof loaded === "object" ? countIn(loaded, chosen) : loaded;
}

/** undefined when a store has just been chosen and its wares are not here yet. */
function countIn(loaded: readonly StoreWithWares[], chosen: readonly Store[]): number | undefined {
  const keys = chosen.map(keyOf);
  const shown = loaded.filter((store) => keys.includes(keyOf(store)));
  return shown.length === keys.length ? linksIn(shown).filter(({ links }) => tabOf(links) === "review").length : undefined;
}
