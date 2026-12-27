import { useSyncExternalStore } from "react";
import { listsNow } from "./own-list";
import { listenToPhoneList, phoneList } from "./phone-list";

export function useOwnLists() {
  const saved = useSyncExternalStore(listenToPhoneList, phoneList);
  const lists = listsNow(saved);
  // Someone else can have removed the one that was shown.
  return { lists, shown: lists.find(({ id }) => id === saved.shownList) };
}
