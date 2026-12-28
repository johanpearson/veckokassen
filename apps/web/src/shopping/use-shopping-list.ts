import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { whenShown } from "../navigation/when-shown";
import { useToday } from "../week/use-today";
import { listenToHousehold } from "./household-changes";
import { listChanges } from "./list-changes";
import type { OwnList } from "./own-list";
import { listenToPhoneList, phoneList } from "./phone-list";
import { shownList } from "./shown-list";
import { listRefreshers, onNetworkChange, type Outcome, sendWaiting, tryRegularly } from "./sync-list";

/** A refused change is still not saved, so the person needs to know until the next try. */
const afterRefresh = (refreshed: Outcome) => (before?: Outcome) => (before === "refused" && refreshed === "done" ? before : refreshed);

/** The week's Mat, or another list. Always shown from the phone's own copy so that it works without a network. */
export function useShoppingList(week: string, other?: OwnList) {
  const listId = other?.id;
  const today = useToday();
  const saved = useSyncExternalStore(listenToPhoneList, phoneList);
  const hasNetwork = useSyncExternalStore(onNetworkChange, () => navigator.onLine);
  const [outcome, setOutcome] = useState<Outcome>();
  const isUnreachable = outcome === "unreachable";

  const { refresh, refreshPart } = useMemo(() => {
    const { refreshList, refreshChecked, refreshOwn } = listRefreshers(week);
    const refresh = () => {
      // Known at once, but the refresh can have to wait for one that hangs.
      if (!navigator.onLine) setOutcome("unreachable");
      // The saved list is shown meanwhile, so say that it is old before the request gives up.
      const tooSlow = setTimeout(setOutcome, 5000, "unreachable");
      return refreshList().then((refreshed) => {
        clearTimeout(tooSlow);
        setOutcome(afterRefresh(refreshed));
        return refreshed;
      });
    };
    return { refresh, refreshPart: { checked_items: refreshChecked, own_items: refreshOwn } };
  }, [week]);
  useEffect(() => {
    // What the person has been told about the rest of the list still holds.
    const showPart = (part: keyof typeof refreshPart) => void refreshPart[part]().then((refreshed) => setOutcome((before) => (refreshed === "done" ? before : refreshed)));
    const stops = [whenShown(refresh), onNetworkChange(refresh), listenToHousehold((changed) => (changed === "anything" ? refresh() : showPart(changed)))];
    return () => {
      for (const stop of stops) stop();
    };
  }, [refresh, refreshPart]);
  useEffect(() => (isUnreachable ? tryRegularly(refresh) : undefined), [isUnreachable, refresh]);

  const send = () => {
    // An old list stays marked as old until it has been fetched.
    void sendWaiting().then((sent) => setOutcome((before) => (before === "unreachable" ? before : sent)));
  };
  return { ...shownList(saved, { week, today, listId }), outcome, hasNetwork, ...listChanges({ week, listId }, send), refresh };
}
