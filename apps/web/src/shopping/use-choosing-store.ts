import { useState } from "react";
import type { ListStore } from "./list-stores";
import { chooseStore } from "./sync-list";

export interface ChoosingStore {
  /** The last choice was not saved. */
  readonly isLost: boolean;
  /** true when it was saved. */
  readonly choose: (store: ListStore) => Promise<boolean>;
}

/** For the whole household and only this week. */
export function useChoosingStore(week: string): ChoosingStore {
  const [isLost, setIsLost] = useState(false);
  const choose = async (store: ListStore) => {
    const isSaved = await chooseStore(week, store);
    setIsLost(!isSaved);
    return isSaved;
  };
  return { isLost, choose };
}
