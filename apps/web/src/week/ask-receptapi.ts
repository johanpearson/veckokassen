import { answerOf, orAfter, supabase } from "../account/supabase";
import type { ReceptApiProblem } from "../recipes/receptapi";
import type { Question } from "./question-for";

type Outcome = ReceptApiProblem | "off";

/** undefined when the database does not answer. Asks nothing of ReceptAPI. */
const statusNow = async () => (await answerOf<"free" | Outcome | null>(supabase.rpc("receptapi_status"))) ?? undefined;

/** Also when the database does not answer. Then the person is told when they ask. */
export const mayAskReceptApi = async () => (await statusNow()) !== "off";

/**
 * The recipes that it finds are in the database. Returns why there are none, or not as many as there could be.
 * Asks the database first, since the function takes a second to start and there is often no use. onFetching is called only when there is.
 */
export async function askReceptApi(question: Question, onFetching?: () => void): Promise<Outcome | undefined> {
  const status = (await statusNow()) ?? "failed";
  if (status !== "free") return status;
  onFetching?.();
  // The function fraga-receptapi itself gives up after 20 seconds.
  const result = await orAfter(25, undefined, supabase.functions.invoke<{ readonly problem?: Outcome }>("fraga-receptapi", { body: question }));
  return result?.data ? result.data.problem : "failed";
}
