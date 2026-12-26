import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import "../navigation/links";
import { restoreScroll } from "../navigation/memory";
import { listen, shownPath } from "../navigation/navigation";
import { StartTabQuestion } from "../profile/StartTabQuestion";
import { NoHouseholdScreen } from "./NoHouseholdScreen";
import { ShownScreen } from "./ShownScreen";
import { forgetSavedRecipes } from "../recipes/saved-recipes";
import { keepSending } from "../shopping/sync-list";
import { useHousehold } from "./use-household";

export function SignedIn() {
  const { household, start } = useHousehold();
  useEffect(() => forgetSavedRecipes, []);
  useEffect(keepSending, []);
  const path = useSyncExternalStore(listen, shownPath);
  useLayoutEffect(() => {
    restoreScroll();
    // The pressed link is gone, so a screen reader starts from the top of the new screen.
    document.getElementById("root")?.focus({ preventScroll: true });
  }, [path]);

  if (household.kind === "none") return <NoHouseholdScreen accountId={household.accountId} />;
  if (household.kind === "found" && !household.startTab) return <StartTabQuestion onAnswer={start} />;
  return <ShownScreen path={path} household={household} />;
}
