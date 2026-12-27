import { askForProfile, type StartTab } from "./profile";
import { orAfter, supabase } from "./supabase";

export type Household = { kind: "loading" | "unreachable" } | { kind: "found"; id: string; startTab: StartTab | null; hasStorePrices: boolean } | { kind: "none"; accountId: string };

const unreachable: Household = { kind: "unreachable" };

async function askForHousehold(): Promise<Household> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return unreachable;
  const { data: profile, error } = await askForProfile();
  if (error) return unreachable;
  return profile ? { kind: "found", id: profile.householdId, startTab: profile.startTab, hasStorePrices: profile.household.hasStorePrices } : { kind: "none", accountId: data.session.user.id };
}

export const loadHousehold = async () => (navigator.onLine ? orAfter(10, unreachable, askForHousehold()) : unreachable);
