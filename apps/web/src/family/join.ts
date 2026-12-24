import { orAfter, supabase } from "../account/supabase";
import type { familyTexts } from "./family.texts";

type Answer = "joined" | "has_household" | Exclude<keyof typeof familyTexts.refusals, "unreachable" | "empty">;

/** Why the code did not work. undefined when the account has a household. */
export async function join(code: string): Promise<keyof typeof familyTexts.refusals | undefined> {
  if (code.trim() === "") return "empty";
  if (!navigator.onLine) return "unreachable";
  const answer: Answer | undefined = (await orAfter(15, undefined, supabase.rpc("accept_invite", { code })))?.data ?? undefined;
  // Someone without a household who gets "has_household" joined at the last try, but the answer was lost.
  return answer === "joined" || answer === "has_household" ? undefined : (answer ?? "unreachable");
}
