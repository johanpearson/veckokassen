import type { ChildAge } from "@veckokassen/domain";
import { answerOf, supabase } from "../account/supabase";
import { familyInvites, type InviteKind } from "./invite-kind";

export interface Member {
  readonly id: string;
  /** Only the person can choose it. */
  readonly name: string | null;
  readonly ageGroup: ChildAge | "adult";
  /** null for a person without an account. */
  readonly accountId: string | null;
  readonly isOwner: boolean;
}

export interface Invite {
  readonly id: string;
  readonly expiresAt: string;
}

export interface Family {
  /** Only the owner can change it. */
  readonly name: string;
  /** The owner first, then the other adults. */
  readonly members: readonly Member[];
  /** Only those that still work. */
  readonly invites: readonly Invite[];
}

/** The database only returns the signed-in account's own household. */
export async function loadFamily(): Promise<Family | "unreachable"> {
  const [household, members, invites] = await Promise.all([askForName(), askForMembers(), askForInvites(familyInvites)]);
  if (!household || !members) return "unreachable";
  return invites ? { ...household, members, invites } : "unreachable";
}

const askForName = () => answerOf(supabase.from("households").select("name").single().overrideTypes<Pick<Family, "name">, { merge: false }>());

export function askForMembers() {
  const asked = supabase.from("members").select("id, name, ageGroup:age_group, accountId:user_id, isOwner:is_owner").order("is_owner", { ascending: false }).order("age_group", { ascending: false }).order("joined_at").order("id");
  return answerOf(asked.overrideTypes<Member[], { merge: false }>());
}

export function askForInvites({ table }: InviteKind) {
  const asked = supabase.from(table).select("id, expiresAt:expires_at").is("used_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false });
  return answerOf(asked.overrideTypes<Invite[], { merge: false }>());
}
