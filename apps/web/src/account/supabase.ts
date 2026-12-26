import { createClient } from "@supabase/supabase-js";

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-auth";

/** 540 means that Supabase has paused the project. The client only knows that 503 will pass, and ends the session for the rest. */
async function fetchFromSupabase(...request: Parameters<typeof fetch>) {
  const response = await fetch(...request);
  return response.status === 540 ? new Response(null, { status: 503 }) : response;
}

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_KEY, {
  // We send no mail with sign-in links. Reading them would let anyone's link switch the account.
  auth: { storageKey, detectSessionInUrl: false },
  global: { fetch: fetchFromSupabase },
});

/** Reads the storage itself, because Supabase reports "no session" when it can't be renewed without a network. */
export const hasSession = () => localStorage.getItem(storageKey) !== null;

const signedInUser = (): { id?: string; email?: string } | undefined => JSON.parse(localStorage.getItem(storageKey) ?? "null")?.user;
/** Both work without a network too. */
export const signedInAccount = () => signedInUser()?.id;
export const signedInEmail = () => signedInUser()?.email;

/** Supabase can wait for more than 30 seconds when the network is bad. */
export const orAfter = <T, F>(seconds: number, fallback: F, answer: PromiseLike<T>): Promise<T | F> =>
  Promise.race([answer, new Promise<F>((resolve) => setTimeout(resolve, seconds * 1000, fallback))]);

/** undefined when the database refused, or did not answer in time. */
export const answerOf = async <T>(asked: PromiseLike<{ data: T }>): Promise<T | undefined> => (navigator.onLine ? (await orAfter(15, undefined, asked))?.data : undefined);

/** "local" keeps the account signed in on other phones. */
export async function signOut(forget: () => void) {
  forget();
  await orAfter(3, undefined, supabase.auth.signOut({ scope: "local" }));
  localStorage.removeItem(storageKey);
  // Again, since an answer can have been saved while we waited. Without a session, no more are.
  forget();
  // Stops a renewal that is still waiting for the server, which could store the session again.
  location.reload();
}
