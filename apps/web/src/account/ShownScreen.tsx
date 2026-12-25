import type { ReactNode } from "react";
import { CheckRoute } from "../check/CheckRoute";
import { FamilyScreen } from "../family/FamilyScreen";
import { InvitedScreen } from "../family/InvitedScreen";
import { HomeScreen } from "../home/HomeScreen";
import type { ShownHousehold } from "../home/HouseholdStatus";
import { ReceiveShare } from "../recipes/ReceiveShare";
import { RecipesRoute } from "../recipes/RecipesRoute";
import { StoresScreen } from "../stores/StoresScreen";
import { WaresScreen } from "../stores/WaresScreen";
import { WeekRoute } from "../week/WeekRoute";

// shortcut: one expression for all addresses, add a router when one needs a third level.
const screenAt = (path: string) => /^(?:(?<simple>dela|familj|butiker(?:\/varor)?)|(?<invite>inbjudan)|(?<check>stickprov)(?:\/(?<checked>[\da-f-]{36}))?|(?<list>vara-recept|vecka-(?<week>\d{4}-W\d\d))(?:\/(?:(?<step>nytt|granska)|(?<shopping>inkopslista)|(?<id>[\da-f-]{36})(?<form>\/andra)?))?)$/.exec(path.slice(import.meta.env.BASE_URL.length))?.groups ?? {};

/** Those that need nothing but their address. */
const simpleScreens: Readonly<Record<string, ReactNode>> = {
  dela: <ReceiveShare />,
  familj: <FamilyScreen />,
  butiker: <StoresScreen />,
  "butiker/varor": <WaresScreen />,
};

/** The screen that the address asks for, for an account with a household. */
export function ShownScreen({ path, household }: { path: string; household: ShownHousehold }) {
  const { simple, invite, check, checked, list, week, step, shopping, id, form } = screenAt(path);
  if (simple) return simpleScreens[simple];
  if (invite) return <InvitedScreen household={household} />;
  if (check) return <CheckRoute id={checked} />;
  if (id || week) return <WeekRoute key={week} askedWeek={week} listUrl={`${import.meta.env.BASE_URL}${list}`} id={id} isEditing={form !== undefined} isShopping={shopping !== undefined} />;
  return list ? <RecipesRoute step={step} /> : <HomeScreen household={household} />;
}
