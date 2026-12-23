import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { CheckRoute } from "../check/CheckRoute";
import { HomeScreen } from "../home/HomeScreen";
import "../navigation/links";
import { restoreScroll } from "../navigation/memory";
import { listen, shownPath } from "../navigation/navigation";
import { type Household, loadHousehold } from "./household";
import { NoHouseholdScreen } from "./NoHouseholdScreen";
import { ReceiveShare } from "../recipes/ReceiveShare";
import { RecipeScreen } from "../recipes/RecipeScreen";
import { forgetSavedRecipes } from "../recipes/saved-recipes";
import { RecipesRoute } from "../recipes/RecipesRoute";

// shortcut: the few screens fit in one expression, add a router when there are more.
const screenAt = (path: string) => /^(?:(?<share>dela)|(?<check>stickprov)(?:\/(?<checked>[\da-f-]{36}))?|(?<list>vara-recept)(?:\/(?:(?<step>nytt|granska)|(?<id>[\da-f-]{36})(?<form>\/andra)?))?)$/.exec(path.slice(import.meta.env.BASE_URL.length))?.groups ?? {};

export function SignedIn() {
  const [household, setHousehold] = useState<Household>({ kind: "loading" });
  useEffect(() => void loadHousehold().then(setHousehold), []);
  useEffect(() => forgetSavedRecipes, []);
  const path = useSyncExternalStore(listen, shownPath);
  useLayoutEffect(() => {
    restoreScroll();
    // The pressed link is gone, so a screen reader starts from the top of the new screen.
    document.getElementById("root")?.focus({ preventScroll: true });
  }, [path]);

  if (household.kind === "none") return <NoHouseholdScreen accountId={household.accountId} />;
  const { share, check, checked, list, step, id, form } = screenAt(path);
  if (share) return <ReceiveShare />;
  if (check) return <CheckRoute id={checked} />;
  if (id) return <RecipeScreen key={id} id={id} isEditing={form !== undefined} />;
  return list ? <RecipesRoute step={step} /> : <HomeScreen household={household} />;
}
