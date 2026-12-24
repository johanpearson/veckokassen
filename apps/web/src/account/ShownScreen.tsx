import { FamilyScreen } from "../family/FamilyScreen";
import { InvitedScreen } from "../family/InvitedScreen";
import { HomeScreen } from "../home/HomeScreen";
import type { ShownHousehold } from "../home/HouseholdStatus";
import { ReceiveShare } from "../recipes/ReceiveShare";
import { RecipesRoute } from "../recipes/RecipesRoute";
import { CheckOrTrial } from "../trial/CheckOrTrial";
import { WeekRoute } from "../week/WeekRoute";

// shortcut: one expression for all addresses, add a router when one needs a third level.
const screenAt = (path: string) => /^(?:(?<share>dela)|(?<family>familj)|(?<invite>inbjudan)|(?<check>stickprov)(?:\/(?<checked>primat|[\da-f-]{36}))?|(?<list>vara-recept|vecka-(?<week>\d{4}-W\d\d))(?:\/(?:(?<step>nytt|granska)|(?<shopping>inkopslista)|(?<id>[\da-f-]{36})(?<form>\/andra)?))?)$/.exec(path.slice(import.meta.env.BASE_URL.length))?.groups ?? {};

/** The screen that the address asks for, for an account with a household. */
export function ShownScreen({ path, household }: { path: string; household: ShownHousehold }) {
  const { share, family, invite, check, checked, list, week, step, shopping, id, form } = screenAt(path);
  if (share) return <ReceiveShare />;
  if (family) return <FamilyScreen />;
  if (invite) return <InvitedScreen household={household} />;
  if (check) return <CheckOrTrial id={checked} />;
  if (id || week) return <WeekRoute key={week} askedWeek={week} listUrl={`${import.meta.env.BASE_URL}${list}`} id={id} isEditing={form !== undefined} isShopping={shopping !== undefined} />;
  return list ? <RecipesRoute step={step} /> : <HomeScreen household={household} />;
}
