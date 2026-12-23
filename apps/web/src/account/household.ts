import { orAfter, supabase } from "./supabase";

export type Household =
  | { kind: "loading" }
  | { kind: "unreachable" }
  | { kind: "none"; accountId: string }
  | { kind: "found"; people: number };

const unreachable: Household = { kind: "unreachable" };

/** The database only returns people in the signed-in account's own household. */
async function askForHousehold(): Promise<Household> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return unreachable;
  const { count, error } = await supabase.from("members").select("*", { count: "exact", head: true });
  if (error || count === null) return unreachable;
  return count === 0 ? { kind: "none", accountId: data.session.user.id } : { kind: "found", people: count };
}

export const loadHousehold = async () => (navigator.onLine ? orAfter(10, unreachable, askForHousehold()) : unreachable);
