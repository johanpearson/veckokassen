import { useCallback, useEffect, useSyncExternalStore } from "react";
import { keepOthers, listenToPhoneList, ownNow, phoneList } from "../shopping/phone-list";
import { onNetworkChange } from "../shopping/sync-list";
import { untoldOn } from "../shopping/untold";
import { loadOthers } from "./others";

/** What the person can tell about a list, and whom. undefined is Mat. */
export function useTelling(listId: string | undefined) {
  const saved = useSyncExternalStore(listenToPhoneList, phoneList);
  const { untold = [], others = [] } = saved;
  const changes = untoldOn({ own: ownNow(saved), untold }, listId);
  const hasChanges = changes.added.length + changes.removed.length > 0;
  const askAgain = useCallback(() => void loadOthers().then((loaded) => loaded && keepOthers(loaded)), []);
  useEffect(() => {
    if (!hasChanges) return undefined;
    askAgain();
    return onNetworkChange(askAgain);
  }, [hasChanges, askAgain]);
  return { changes, others, canTell: hasChanges && others.length > 0, askAgain };
}
export type Telling = ReturnType<typeof useTelling>;
