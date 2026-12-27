import { answerOf, supabase } from "../account/supabase";
import type { Outcome, Refusal } from "./outcome";

export async function leaveHousehold(andDeleteIt: boolean): Promise<Outcome> {
  const answer = await answerOf<"left" | Refusal | null>(supabase.rpc("leave_household", { and_delete_it: andDeleteIt }));
  return answer === "left" ? "done" : (answer ?? "unsure");
}
