import { type Connection, receptApi } from "@veckokassen/recipe-sources";
import { endFailedVisit } from "../_shared/end-visit.ts";
import type { Database } from "./database.ts";

export type { Database } from "./database.ts";

interface Surroundings extends Omit<Connection, "key"> {
  readonly key: string | undefined;
  readonly database: Database;
}

/** The answers are described in docs/plan/plan.json, interface job-borttagna. They end up in a public log, so they never name a recipe. */
export async function removeRecipes({ key, fetch, database }: Surroundings): Promise<Response> {
  const claim = await database.claim();
  if (claim.status === "done") return Response.json({});
  if (claim.status !== "free") return failed(claim.status);
  if (!key) return database.release({}).then(() => failed("noKey"));
  try {
    const slugs = await receptApi({ key, fetch }).removedSince(claim);
    return Response.json({ removed: await database.remove(slugs) });
  } catch (error) {
    return failed(await endFailedVisit(error, database.release));
  }
}

/** The status makes the job red in GitHub. */
const failed = (problem: string) => Response.json({ problem }, { status: 502 });
