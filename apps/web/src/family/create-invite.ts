import { orAfter, supabase } from "../account/supabase";

export interface NewInvite {
  readonly id: string;
  /** Only the database's hash of it is saved, so this is the only time it can be shown. */
  readonly code: string;
}

export async function createInvite(): Promise<NewInvite | undefined> {
  if (!navigator.onLine) return undefined;
  return (await orAfter(15, undefined, supabase.rpc("create_invite")))?.data ?? undefined;
}
