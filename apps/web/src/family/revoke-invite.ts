import { answerOf, supabase } from "../account/supabase";
import type { Invite } from "./family";

/** The database leaves a used invite as it is. */
export async function revokeInvite({ id }: Invite): Promise<"revoked" | "alreadyUsed" | "notRevoked"> {
  const revoked = await answerOf<unknown[] | null>(supabase.from("invites").update({ revoked_at: new Date().toISOString() }).eq("id", id).select("id"));
  if (!revoked) return "notRevoked";
  return revoked.length > 0 ? "revoked" : "alreadyUsed";
}
