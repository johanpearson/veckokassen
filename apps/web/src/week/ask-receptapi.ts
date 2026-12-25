import type { CountedType } from "@veckokassen/domain";
import { answerOf, orAfter, supabase } from "../account/supabase";
import type { ReceptApiProblem } from "../recipes/receptapi";

type Outcome = ReceptApiProblem | "off";

/**
 * The recipes that it finds are in the database. Returns why there are none, or not as many as there could be.
 * Asks the database first, since the function takes a second to start and there is often no use. onFetching is called only when there is.
 */
export async function askReceptApi(types: readonly CountedType[], onFetching: () => void): Promise<Outcome | undefined> {
  const status = (await answerOf<"free" | Outcome | null>(supabase.rpc("receptapi_status"))) ?? "failed";
  if (status !== "free") return status;
  onFetching();
  // The function fraga-receptapi itself gives up after 20 seconds.
  const result = await orAfter(25, undefined, supabase.functions.invoke<{ readonly problem?: Outcome }>("fraga-receptapi", { body: { types } }));
  return result?.data ? result.data.problem : "failed";
}
