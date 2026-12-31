import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { GuideScreen } from "../guide/GuideScreen";
import "../navigation/links";
import { restoreScroll } from "../navigation/memory";
import { listen, shownPath } from "../navigation/navigation";
import { StartTabQuestion } from "../profile/StartTabQuestion";
import type { Household } from "./household";
import { NoHouseholdScreen } from "./NoHouseholdScreen";
import { ShownScreen } from "./ShownScreen";
import { keepNotices } from "../notices/keep-notices";
import { reviewUrl } from "../recipes/recipes-url";
import { forgetSavedRecipes } from "../recipes/saved-recipes";
import { keepSending } from "../shopping/sync-list";
import { WelcomeScreen } from "../welcome/WelcomeScreen";
import { useHousehold } from "./use-household";

/** The guide sends each fetched recipe to its review, and is there again after it. */
const guideStepAt = (path: string, household: Household) => (household.kind === "found" && path !== reviewUrl ? household.guideStep : undefined);

export function SignedIn() {
  const { household, start, moveGuide } = useHousehold();
  useEffect(() => forgetSavedRecipes, []);
  useEffect(keepSending, []);
  useEffect(() => keepNotices(() => {}), []);
  const path = useSyncExternalStore(listen, shownPath);
  useLayoutEffect(() => {
    restoreScroll();
    // The pressed link is gone, so a screen reader starts from the top of the new screen.
    document.getElementById("root")?.focus({ preventScroll: true });
  }, [path]);

  if (household.kind === "none") return <NoHouseholdScreen accountId={household.accountId} />;
  if (household.kind === "found" && !household.startTab) return household.isOwner ? <StartTabQuestion onAnswer={start} /> : <WelcomeScreen householdName={household.name} onDone={start} />;
  const guideStep = guideStepAt(path, household);
  if (guideStep) return <GuideScreen step={guideStep} onMove={moveGuide} />;
  return <ShownScreen path={path} household={household} />;
}
