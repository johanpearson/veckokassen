import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { whenShown } from "../navigation/when-shown";
import { useToday } from "../week/use-today";
import type { Mark } from "./checked-items";
import { listenToHousehold } from "./household-changes";
import { addWaiting, listenToPhoneList, phoneList } from "./phone-list";
import { shownList } from "./shown-list";
import { listRefreshers, onNetworkChange, type Outcome, sendWaiting, tryRegularly } from "./sync-list";

/** A refused change is still not saved, so the person needs to know until the next try. */
const afterRefresh = (refreshed: Outcome) => (before?: Outcome) => (before === "refused" && refreshed === "done" ? before : refreshed);

/** The week's list, always shown from the phone's own copy so that it works without a network. */
export function useShoppingList(week: string) {
  const today = useToday();
  const saved = useSyncExternalStore(listenToPhoneList, phoneList);
  const hasNetwork = useSyncExternalStore(onNetworkChange, () => navigator.onLine);
  const [outcome, setOutcome] = useState<Outcome>();
  const isUnreachable = outcome === "unreachable";

  const { refresh, refreshChecked } = useMemo(() => {
    const { refreshList, refreshChecked } = listRefreshers(week);
    const refresh = () => {
      // Known at once, but the refresh can have to wait for one that hangs.
      if (!navigator.onLine) setOutcome("unreachable");
      // The saved list is shown meanwhile, so say that it is old before the request gives up.
      const tooSlow = setTimeout(setOutcome, 5000, "unreachable");
      void refreshList().then((refreshed) => {
        clearTimeout(tooSlow);
        setOutcome(afterRefresh(refreshed));
      });
    };
    return { refresh, refreshChecked };
  }, [week]);
  useEffect(() => {
    // What the person has been told about the rest of the list still holds.
    const showChecked = () => void refreshChecked().then((refreshed) => setOutcome((before) => (refreshed === "done" ? before : refreshed)));
    const stops = [whenShown(refresh), onNetworkChange(refresh), listenToHousehold((changed) => (changed === "checked" ? showChecked() : refresh()))];
    return () => {
      for (const stop of stops) stop();
    };
  }, [refresh, refreshChecked]);
  useEffect(() => (isUnreachable ? tryRegularly(refresh) : undefined), [isUnreachable, refresh]);

  const change = (mark: Omit<Mark, "week">) => {
    addWaiting({ week, ...mark });
    // An old list stays marked as old until it has been fetched.
    void sendWaiting().then((sent) => setOutcome((before) => (before === "unreachable" ? before : sent)));
  };

  return { ...shownList(saved, { week, today }), outcome, hasNetwork, change, refresh };
}
