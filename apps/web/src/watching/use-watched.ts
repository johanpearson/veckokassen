import { useWares } from "../stores/use-wares";
import { type DeclinedWare, declineWare, undoDecline } from "./declined-wares";
import { shownWares } from "./shown-wares";
import { useLoaded } from "./use-loaded";
import { useStoreSearch } from "./use-store-search";
import { saveBrand, stopWatching, type WatchedWare, watchWare } from "./watched-wares";

/** For the screen Köper ofta. */
export function useWatched() {
  // shortcut: loads the searches for everything the household has, as ChooseProductSheet does. Ask only for the watched ones if the screen gets slow.
  const { stores, wares, isUnreachable, load: loadLinks, save: saveLinks } = useWares();
  const { loaded, isUnreachable: isWatchedUnreachable, load, during } = useLoaded();
  const { status, search } = useStoreSearch(() => Promise.all([load(), loadLinks()]));
  const isLoaded = loaded !== undefined && stores !== undefined;

  return {
    wares: isLoaded ? shownWares(loaded.watched, { wares, stores: stores.length, offers: loaded.offers }) : undefined,
    suggested: loaded?.suggested ?? [],
    hasStores: stores?.length !== 0,
    isUnreachable: isUnreachable || isWatchedUnreachable,
    searchStatus: status,
    search,
    watch: (ware: WatchedWare) => during(watchWare(ware)),
    choose: (ware: WatchedWare) => during(saveBrand(ware)),
    stop: (ware: WatchedWare) => during(stopWatching(ware)),
    decline: (ware: DeclinedWare) => during(declineWare(ware)),
    undoDecline: (ware: DeclinedWare) => during(undoDecline(ware)),
    /** false when it was not saved. */
    link: (reviewed: Parameters<typeof saveLinks>[0]) => during(saveLinks(reviewed)),
  };
}
export type Watching = ReturnType<typeof useWatched>;
