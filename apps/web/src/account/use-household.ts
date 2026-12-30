import { useEffect, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import { forgetFetchedPrices } from "../shopping/phone-prices";
import { onNetworkChange } from "../shopping/sync-list";
import { forgetFormerHousehold } from "./forget-household";
import { type Household, loadHousehold } from "./household";
import { moveGuideIn } from "./move-guide";
import type { StartTab } from "./profile";
import { goToStartTab, keepStartTab, openKeptStartTab, openStartTab } from "./start-tab";
import { keepStorePrices } from "./store-prices";

function showStorePrices(isOn: boolean) {
  keepStorePrices(isOn);
  if (!isOn) forgetFetchedPrices();
}

/** The account's household, with the app opened on the tab that the person has chosen. */
export function useHousehold() {
  const [household, setHousehold] = useState<Household>(() => {
    // Before anything is shown, or Hem would be seen first. Does nothing the second time.
    openKeptStartTab();
    return { kind: "loading" };
  });
  useEffect(() => {
    let isOpening = true;
    const load = async () => {
      const loaded = await loadHousehold();
      const isFormer = forgetFormerHousehold(loaded);
      if (loaded.kind === "found") showStorePrices(loaded.hasStorePrices);
      // The person has left or been taken out since the app was opened.
      if (!isOpening) return isFormer && location.reload();
      isOpening = false;
      setHousehold(loaded);
      if (loaded.kind !== "found" || !loaded.startTab) return;
      keepStartTab(loaded.startTab);
      openStartTab(loaded.startTab);
    };
    const stops = [whenShown(load), onNetworkChange(load)];
    return () => {
      for (const stop of stops) stop();
    };
  }, []);
  /** The person who has just joined has answered. */
  const start = (startTab: StartTab) => {
    keepStartTab(startTab);
    setHousehold((now) => (now.kind === "found" ? { ...now, startTab } : now));
    goToStartTab(startTab);
  };
  return { household, start, moveGuide: moveGuideIn(setHousehold) };
}
