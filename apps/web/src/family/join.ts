import { answerOf, supabase } from "../account/supabase";

/** What accept_invite in the database answers when the code did not work. */
const refusals = ["has_household", "unknown", "used", "revoked", "expired", "too_many_tries"] as const;
export type Refusal = (typeof refusals)[number] | "empty" | "unreachable";

/** Why the code did not work. undefined when the account has joined. */
export async function join(code: string): Promise<Refusal | undefined> {
  if (code.trim() === "") return "empty";
  const answer = await answerOf<unknown>(supabase.rpc("accept_invite", { code }));
  return answer === "joined" ? undefined : (refusals.find((refusal) => refusal === answer) ?? "unreachable");
}
