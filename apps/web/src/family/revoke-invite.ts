import { orAfter, supabase } from "../account/supabase";
import type { Invite } from "./family";

/** false when the database refused, or did not answer in time. */
export async function revokeInvite({ id }: Invite): Promise<boolean> {
  if (!navigator.onLine) return false;
  const result = await orAfter(15, undefined, supabase.from("invites").update({ revoked_at: new Date().toISOString() }).eq("id", id));
  return result?.error === null;
}
