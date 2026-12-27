import type { NearbyStore } from "@veckokassen/price-sources";
import { orAfter, supabase } from "../account/supabase";

/** Why there was no answer, or why the search stopped before everything was done. */
export type Problem = "off" | "signedOut" | "noHousehold" | "noPlace" | "unknownPlace" | "noKey" | "refused" | "busy" | "usedUp" | "failed" | "offline";

const problems: Readonly<Record<number, Problem>> = { 400: "noPlace", 401: "signedOut", 403: "noHousehold" };

interface Answer {
  /** Near the place, the nearest first. */
  readonly stores?: readonly NearbyStore[];
  /** How many searches are left. */
  readonly left?: number;
  readonly problem?: Problem;
}

/** "wares" searches a few wares and saves what they gave, so ask again until nothing is left. The function fraga-primat itself gives up after 45 seconds. */
export async function askPrimat(question: { readonly place: string } | { readonly wares: true }): Promise<Answer> {
  if (!navigator.onLine) return { problem: "offline" };
  const result = await orAfter(60, undefined, supabase.functions.invoke<Answer>("fraga-primat", { body: question }));
  return result?.data ?? { problem: problems[result?.response?.status ?? 0] ?? "failed" };
}
