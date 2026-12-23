import { orAfter } from "../account/supabase";

/** false when the database refused, or did not answer in time. */
export async function succeeds(change: PromiseLike<{ error: unknown }>): Promise<boolean> {
  const result = await orAfter(15, undefined, change);
  return result?.error === null;
}
