import { useEffect, useState } from "react";
import { HomeScreen } from "../home/HomeScreen";
import { type Household, loadHousehold } from "./household";
import { NoHouseholdScreen } from "./NoHouseholdScreen";

export function SignedIn() {
  const [household, setHousehold] = useState<Household>({ kind: "loading" });
  useEffect(() => void loadHousehold().then(setHousehold), []);
  return household.kind === "none" ? <NoHouseholdScreen accountId={household.accountId} /> : <HomeScreen household={household} />;
}
