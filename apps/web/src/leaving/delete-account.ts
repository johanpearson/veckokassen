import { orAfter, supabase } from "../account/supabase";
import type { Outcome, Refusal } from "./outcome";

/** The person leaves the household too. */
export async function deleteAccount(andHousehold: boolean): Promise<Outcome> {
  const result = await orAfter(20, undefined, supabase.functions.invoke<{ readonly problem?: Refusal }>("radera-konto", { body: { andHousehold } }));
  if (result?.response?.status === 401) return "signedOut";
  return result?.data ? (result.data.problem ?? "done") : "unsure";
}
