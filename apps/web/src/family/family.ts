import type { ChildAge } from "@veckokassen/domain";
import { orAfter, supabase } from "../account/supabase";

export interface Member {
  readonly id: string;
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
  /** The owner first, then the other adults. */
  readonly members: readonly Member[];
  /** Only those that still work. */
  readonly invites: readonly Invite[];
}

/** The database only returns the signed-in account's own household. */
export async function loadFamily(): Promise<Family | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const [members, invites] = await Promise.all([askForMembers(), askForInvites()]);
  return members && invites ? { members, invites } : "unreachable";
}

async function askForMembers() {
  const asked = supabase.from("members").select("id, ageGroup:age_group, accountId:user_id, isOwner:is_owner").order("is_owner", { ascending: false }).order("age_group", { ascending: false }).order("user_id").order("id");
  return (await orAfter(15, undefined, asked.overrideTypes<Member[], { merge: false }>()))?.data;
}

async function askForInvites() {
  const asked = supabase.from("invites").select("id, expiresAt:expires_at").is("used_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false });
  return (await orAfter(15, undefined, asked.overrideTypes<Invite[], { merge: false }>()))?.data;
}
