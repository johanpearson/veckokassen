import type { ReactNode } from "react";
import type { Household } from "./household";
import { FamilyScreen } from "../family/FamilyScreen";
import { InvitedScreen } from "../family/InvitedScreen";
import { AllergyScreen } from "../guide/AllergyScreen";
import { HowItWorksScreen } from "../how-it-works/HowItWorksScreen";
import { HouseholdsScreen } from "../households/HouseholdsScreen";
import { HomeScreen } from "../home/HomeScreen";
import { PlanScreen } from "../plan/PlanScreen";
import { UsualScreen } from "../plan/UsualScreen";
import { PasswordScreen } from "../profile/PasswordScreen";
import { ProfileScreen } from "../profile/ProfileScreen";
import { ReceiveShare } from "../recipes/ReceiveShare";
import { RecipesRoute } from "../recipes/RecipesRoute";
import { StoresScreen } from "../stores/StoresScreen";
import { WithStorePrices } from "../stores/WithStorePrices";
import { WatchedScreen } from "../watching/WatchedScreen";
import { WeekRoute } from "../week/WeekRoute";

// A new address needs a line in screens-above.ts too, or back from a shared link leaves the app.
// shortcut: one expression for all addresses, add a router when one needs a third level.
const screenAt = (path: string) => /^(?:(?<simple>allergier|dela|planera|standardval|familj|butiker|koper-ofta|profil(?:\/(?:losenord|hushall|sa-funkar))?)|(?<invite>inbjudan|nytt-hushall)|(?<list>vara-recept|vecka-(?<week>\d{4}-W\d\d))(?:\/(?:(?<step>nytt|granska)|(?<shopping>inkopslista)|(?<id>[\da-f-]{36})(?<form>\/andra)?))?)$/.exec(path.slice(import.meta.env.BASE_URL.length))?.groups ?? {};

/** Those that need nothing but their address. */
const simpleScreens: Readonly<Record<string, ReactNode>> = {
  allergier: <AllergyScreen />,
  dela: <ReceiveShare />,
  planera: <PlanScreen />,
  standardval: <UsualScreen />,
  familj: <FamilyScreen />,
  butiker: (
    <WithStorePrices>
      <StoresScreen />
    </WithStorePrices>
  ),
  "koper-ofta": (
    <WithStorePrices>
      <WatchedScreen />
    </WithStorePrices>
  ),
  profil: <ProfileScreen />,
  "profil/losenord": <PasswordScreen />,
  "profil/sa-funkar": <HowItWorksScreen />,
  "profil/hushall": <HouseholdsScreen />,
};

/** The screen that the address asks for, for an account with a household. */
export function ShownScreen({ path, household }: { path: string; household: Exclude<Household, { kind: "none" }> }) {
  const { simple, invite, list, week, step, shopping, id, form } = screenAt(path);
  if (simple) return simpleScreens[simple];
  if (invite) return <InvitedScreen household={household} />;
  if (id || week) return <WeekRoute key={week} askedWeek={week} listUrl={`${import.meta.env.BASE_URL}${list}`} id={id} isEditing={form !== undefined} isShopping={shopping !== undefined} />;
  return list ? <RecipesRoute step={step} /> : <HomeScreen />;
}
