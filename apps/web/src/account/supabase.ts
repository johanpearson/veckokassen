import { createClient } from "@supabase/supabase-js";

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-auth";

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, {
  // We send no mail with sign-in links. Reading them would let anyone's link switch the account.
  auth: { storageKey, detectSessionInUrl: false },
});

/** Reads the storage itself, because Supabase reports "no session" when it can't be renewed without a network. */
export const hasSession = () => localStorage.getItem(storageKey) !== null;

/** The id of the signed-in account, also without a network. */
export const signedInAccount = (): string | undefined => JSON.parse(localStorage.getItem(storageKey) ?? "null")?.user?.id;

/** Supabase can wait for more than 30 seconds when the network is bad. */
export const orAfter = <T, F>(seconds: number, fallback: F, answer: PromiseLike<T>): Promise<T | F> =>
  Promise.race([answer, new Promise<F>((resolve) => setTimeout(resolve, seconds * 1000, fallback))]);

/** "local" keeps the account signed in on other phones. */
export async function signOut(forget: () => void) {
  await orAfter(3, undefined, supabase.auth.signOut({ scope: "local" }));
  localStorage.removeItem(storageKey);
  // After the session, so that a late answer cannot be saved again.
  forget();
  // Stops a renewal that is still waiting for the server, which could store the session again.
  location.reload();
}
