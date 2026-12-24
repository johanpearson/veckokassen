import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { addWaiting, checkedNow, listenToPhoneList, phoneList } from "./phone-list";
import { listRefresher, onNetworkChange, type Outcome, sendWaiting, tryRegularly } from "./sync-list";

/** The week's list, always shown from the phone's own copy so that it works without a network. */
export function useShoppingList(week: string) {
  const saved = useSyncExternalStore(listenToPhoneList, phoneList);
  const hasNetwork = useSyncExternalStore(onNetworkChange, () => navigator.onLine);
  const [outcome, setOutcome] = useState<Outcome>();
  const isUnreachable = outcome === "unreachable";

  const refresh = useMemo(() => {
    const refreshList = listRefresher(week);
    return () => {
      // The saved list is shown meanwhile, so say that it is old before the request gives up.
      const tooSlow = setTimeout(setOutcome, 5000, "unreachable");
      void refreshList().then((refreshed) => {
        clearTimeout(tooSlow);
        setOutcome(refreshed);
      });
    };
  }, [week]);
  useEffect(() => {
    refresh();
    return onNetworkChange(refresh);
  }, [refresh]);
  useEffect(() => (isUnreachable ? tryRegularly(refresh) : undefined), [isUnreachable, refresh]);

  const change = (item: string, quantity: string | undefined) => {
    addWaiting({ week, item, quantity });
    // An old list stays marked as old until it has been fetched.
    void sendWaiting().then((sent) => setOutcome((before) => (before === "unreachable" ? before : sent)));
  };

  return { list: saved.lists[week], checked: checkedNow(saved, week), outcome, hasNetwork, change };
}
