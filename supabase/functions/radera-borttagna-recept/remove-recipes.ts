import { type Connection, receptApi } from "@veckokassen/recipe-sources";
import { endFailedVisit } from "../_shared/end-visit.ts";
import type { Database } from "./database.ts";

export type { Database } from "./database.ts";

interface Surroundings extends Omit<Connection, "key"> {
  readonly key: string | undefined;
  readonly database: Database;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
}

/** The families' visits use at most 90 of the day's 100. */
const maxCalls = 10;

/** The answers are described in docs/plan/plan.json, interface job-borttagna. They end up in a public log, so they never name a recipe. */
export async function removeRecipes({ key, fetch, database, pause }: Surroundings): Promise<Response> {
  const claim = await database.claim();
  if (claim.status === "done") return Response.json({});
  if (claim.status !== "free") return failed(claim.status);
  if (!key) return database.release({}).then(() => failed("noKey"));
  try {
    const slugs = await everyRemoved({ source: receptApi({ key, fetch }), since: claim.since, pause });
    return Response.json({ removed: await database.remove(slugs) });
  } catch (error) {
    return failed(await endFailedVisit(error, database.release));
  }
}

interface Question extends Pick<Surroundings, "pause"> {
  readonly source: ReturnType<typeof receptApi>;
  readonly since: string;
}

async function everyRemoved({ source, since, pause }: Question): Promise<readonly string[]> {
  const slugs: string[] = [];
  for (let call = 1; call <= maxCalls; call += 1) {
    const page = await source.removed({ since, offset: slugs.length });
    slugs.push(...page.slugs);
    if (page.isLast) return slugs;
    await pause();
  }
  throw new Error("the list is too long");
}

/** The status makes the job red in GitHub. */
const failed = (problem: string) => Response.json({ problem }, { status: 502 });
