import { estimatedWares } from "@veckokassen/domain";
import { type Connection, primat } from "@veckokassen/price-sources";
import type { Database } from "../_shared/primat-database.ts";
import { searchWares, type Visit } from "../_shared/search-wares.ts";

interface Surroundings extends Omit<Connection, "key">, Pick<Visit, "pause"> {
  readonly key: string | undefined;
  readonly database: Database;
}

/** Then the search goes on the next night. */
const canWait: readonly (string | undefined)[] = [undefined, "usedUp", "busy"];

/** A few of the searches that are left. The answers are described in docs/plan/plan.json, interface job-varor. They end up in a public log, so they never name a store. */
export async function searchAtNight({ key, database, fetch, pause }: Surroundings): Promise<Response> {
  const answer = key ? await searchWares({ source: primat({ key, fetch }), database, pause }) : await withoutKey(database);
  // The status makes the job red in GitHub.
  return Response.json(answer, { status: canWait.includes(answer.problem) ? 200 : 502 });
}

/** The key is only missed when there is something to search. */
async function withoutKey(database: Database) {
  const [next] = await database.waresToSearch(estimatedWares);
  return next ? { left: next.left_to_search, problem: "noKey" } : { left: 0 };
}
