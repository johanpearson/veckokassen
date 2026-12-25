import { useCallback, useEffect, useRef, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import { loadWares } from "./load-wares";
import { saveLinks } from "./save-links";
import { keyOf } from "./store";
import { linksIn, type StoreWithWares, type WareLinks } from "./ware-links";

/** What the searches have given. Loaded again now and then, since the search goes on and others in the household also review. */
export function useWares() {
  const [stores, setStores] = useState<readonly StoreWithWares[]>();
  const [isUnreachable, setIsUnreachable] = useState(false);
  const changes = useRef(0);

  const load = useCallback(async () => {
    let before: number;
    let loaded: Awaited<ReturnType<typeof loadWares>>;
    do {
      before = changes.current;
      loaded = await loadWares();
      // The answer can be from before something that was saved meanwhile.
    } while (before !== changes.current);
    setIsUnreachable(!loaded);
    if (loaded) setStores(loaded);
  }, []);
  useEffect(() => whenShown(() => void load()), [load]);

  /** false when it was not saved. */
  const save = async (reviewed: WareLinks) => {
    changes.current += 1;
    const isSaved = await saveLinks(reviewed);
    changes.current += 1;
    // Some of it can have been saved.
    if (!isSaved) void load();
    else setStores((all) => all?.map((store) => withLinks(store, reviewed)));
    return isSaved;
  };
  return { stores, wares: linksIn(stores ?? []), isUnreachable, load, save };
}

function withLinks(store: StoreWithWares, { ware, links }: WareLinks): StoreWithWares {
  const link = links.find((other) => keyOf(other.store) === keyOf(store));
  if (!link) return store;
  const reviewed = { isReviewed: true, product: link.product ?? null };
  return { ...store, wares: store.wares.map((other) => (other.ware === ware ? { ...other, ...reviewed } : other)) };
}
