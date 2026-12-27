import { answerOf, supabase } from "../account/supabase";

/** What the database answers when the code did not work. */
const refusals = ["has_household", "unknown", "used", "revoked", "expired", "too_many_tries"] as const;
export type Refusal = (typeof refusals)[number] | "empty" | "noName" | "unreachable";

const refusalFor = (answer: unknown): Refusal => refusals.find((refusal) => refusal === answer) ?? "unreachable";

/** "new_household" when the code is for startHousehold instead. It still works. */
export async function join(code: string): Promise<"joined" | "new_household" | Refusal> {
  if (code.trim() === "") return "empty";
  const answer = await answerOf<unknown>(supabase.rpc("accept_invite", { code }));
  return answer === "joined" || answer === "new_household" ? answer : refusalFor(answer);
}

/** The account owns the new household. */
export async function startHousehold({ code, name }: { code: string; name: string }): Promise<"created" | Refusal> {
  if (code.trim() === "") return "empty";
  if (name.trim() === "") return "noName";
  const answer = await answerOf<unknown>(supabase.rpc("create_household", { code, name }));
  return answer === "created" ? answer : refusalFor(answer);
}
