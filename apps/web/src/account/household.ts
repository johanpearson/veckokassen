import { type GuideStep, stepOf } from "../guide/guide";
import { askForProfile, type StartTab } from "./profile";
import { orAfter, supabase } from "./supabase";

interface FoundHousehold {
  kind: "found";
  id: string;
  startTab: StartTab | null;
  hasStorePrices: boolean;
  name: string;
  isOwner: boolean;
  /** Only for the owner, and only until the guide is done. */
  guideStep: GuideStep | undefined;
}
export type Household = { kind: "loading" | "unreachable" } | FoundHousehold | { kind: "none"; accountId: string };

const unreachable: Household = { kind: "unreachable" };

async function askForHousehold(): Promise<Household> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return unreachable;
  const { data: profile, error } = await askForProfile();
  if (error) return unreachable;
  if (!profile) return { kind: "none", accountId: data.session.user.id };
  const { householdId, startTab, isOwner, household } = profile;
  return { kind: "found", id: householdId, startTab, name: household.name, isOwner, hasStorePrices: household.hasStorePrices, guideStep: isOwner ? stepOf(household.guide) : undefined };
}

export const loadHousehold = async () => (navigator.onLine ? orAfter(10, unreachable, askForHousehold()) : unreachable);
