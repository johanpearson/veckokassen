import { answerOf, supabase } from "../account/supabase";
import type { Invite } from "./family";
import type { InviteKind } from "./invite-kind";

export interface NewInvite extends Invite {
  /** Only the database's hash of it is saved, so this is the only time it can be shown. */
  readonly code: string;
}

/** undefined when the database refused, or did not answer in time. */
export const createInvite = async ({ create }: InviteKind) => (await answerOf<NewInvite | null>(supabase.rpc(create))) ?? undefined;
