import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import "../navigation/links";
import { restoreScroll } from "../navigation/memory";
import { listen, shownPath } from "../navigation/navigation";
import { type Household, loadHousehold } from "./household";
import { NoHouseholdScreen } from "./NoHouseholdScreen";
import { ShownScreen } from "./ShownScreen";
import { forgetSavedRecipes } from "../recipes/saved-recipes";
import { keepSending } from "../shopping/sync-list";

export function SignedIn() {
  const [household, setHousehold] = useState<Household>({ kind: "loading" });
  useEffect(() => void loadHousehold().then(setHousehold), []);
  useEffect(() => forgetSavedRecipes, []);
  useEffect(keepSending, []);
  const path = useSyncExternalStore(listen, shownPath);
  useLayoutEffect(() => {
    restoreScroll();
    // The pressed link is gone, so a screen reader starts from the top of the new screen.
    document.getElementById("root")?.focus({ preventScroll: true });
  }, [path]);

  if (household.kind === "none") return <NoHouseholdScreen accountId={household.accountId} />;
  return <ShownScreen path={path} household={household} />;
}
