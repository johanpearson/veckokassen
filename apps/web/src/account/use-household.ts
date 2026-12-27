import { useEffect, useState } from "react";
import { type Household, loadHousehold } from "./household";
import type { StartTab } from "./profile";
import { goToStartTab, keepStartTab, openKeptStartTab, openStartTab } from "./start-tab";

/** The account's household, with the app opened on the tab that the person has chosen. */
export function useHousehold() {
  const [household, setHousehold] = useState<Household>(() => {
    // Before anything is shown, or Hem would be seen first. Does nothing the second time.
    openKeptStartTab();
    return { kind: "loading" };
  });
  useEffect(
    () =>
      void loadHousehold().then((loaded) => {
        setHousehold(loaded);
        if (loaded.kind !== "found" || !loaded.startTab) return;
        keepStartTab(loaded.startTab);
        openStartTab(loaded.startTab);
      }),
    [],
  );
  /** The person who has just joined has answered. */
  const start = (startTab: StartTab) => {
    keepStartTab(startTab);
    setHousehold({ kind: "found", startTab });
    goToStartTab(startTab);
  };
  return { household, start };
}
