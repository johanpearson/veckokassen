import { useEffect, useState } from "react";
import { HomeScreen } from "../home/HomeScreen";
import { type Household, loadHousehold } from "./household";
import { NoHouseholdScreen } from "./NoHouseholdScreen";
import { RecipesScreen } from "../recipes/RecipesScreen";

// shortcut: two addresses need no router, add one when a screen has something of its own in the address.
const isRecipes = location.pathname === `${import.meta.env.BASE_URL}vara-recept`;

export function SignedIn() {
  const [household, setHousehold] = useState<Household>({ kind: "loading" });
  useEffect(() => void loadHousehold().then(setHousehold), []);
  if (household.kind === "none") return <NoHouseholdScreen accountId={household.accountId} />;
  return isRecipes ? <RecipesScreen /> : <HomeScreen household={household} />;
}
