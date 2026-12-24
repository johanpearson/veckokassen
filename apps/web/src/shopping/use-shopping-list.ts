import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { addWaiting, checkedNow, listenToPhoneList, phoneList } from "./phone-list";
import { listRefresher, onNetworkChange, type Outcome, sendWaiting, tryRegularly } from "./sync-list";

/** The week's list, always shown from the phone's own copy so that it works without a network. */
export function useShoppingList(week: string) {
  const saved = useSyncExternalStore(listenToPhoneList, phoneList);
  const [outcome, setOutcome] = useState<Outcome>();
  const isUnreachable = outcome === "unreachable";

  const refresh = useMemo(() => {
    const refreshList = listRefresher(week);
    return () => void refreshList().then(setOutcome);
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

  return { list: saved.lists[week], checked: checkedNow(saved, week), outcome, change };
}
