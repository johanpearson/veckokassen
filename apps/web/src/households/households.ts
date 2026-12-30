import { answerOf, supabase } from "../account/supabase";
import { askForInvites, type Invite } from "../family/family";
import { type ApiUsage, askForUsage } from "./api-usage";
import { householdInvites } from "./household-invites";

/** Nothing about what they plan or buy. */
export interface HouseholdInApp {
  readonly id: string;
  readonly name: string;
  /** With and without an account. */
  readonly people: number;
  /** Otherwise it only has our own estimates, and what it has paid itself. */
  readonly hasStorePrices: boolean;
}

export interface Households {
  readonly households: readonly HouseholdInApp[];
  /** Only those that still work. */
  readonly invites: readonly Invite[];
  /** Nothing when only this could not be reached. */
  readonly usage: ApiUsage | null | undefined;
}

/** undefined when the database did not answer. */
export const askIfRunsApp = () => answerOf<boolean | null>(supabase.rpc("runs_app"));

/** The database refuses everyone but whoever runs the app. */
export async function loadHouseholds(): Promise<Households | "notYours" | "unreachable"> {
  const runsApp = await askIfRunsApp();
  if (runsApp === false) return "notYours";
  if (!runsApp) return "unreachable";
  const [households, invites, usage] = await Promise.all([answerOf<HouseholdInApp[] | null>(supabase.rpc("households_in_app")), askForInvites(householdInvites), askForUsage()]);
  return households && invites ? { households, invites, usage } : "unreachable";
}
