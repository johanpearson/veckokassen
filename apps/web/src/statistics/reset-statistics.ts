import { answerOf, supabase } from "../account/supabase";
import { dayOf } from "../shopping/own-item";

/** Counts from tomorrow, since what was bought today has no time. Only for the owner. false when the database refused, or did not answer in time. */
export async function resetStatistics(): Promise<boolean> {
  const today = new Date();
  const tomorrow = dayOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
  return (await answerOf<unknown>(supabase.rpc("reset_statistics", { first_day: tomorrow }))) === true;
}
