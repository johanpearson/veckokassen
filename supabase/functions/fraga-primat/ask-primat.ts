import { estimatedWares } from "@veckokassen/domain";
import { type Connection, primat, Refused, rowsPerSearch } from "@veckokassen/price-sources";
import type { Access } from "../_shared/access.ts";
import type { Database, WareToSearch } from "./database.ts";

export type { Database } from "./database.ts";

export interface Surroundings extends Omit<Connection, "key"> {
  readonly accessOf: (request: Request) => Promise<Access>;
  readonly key: string | undefined;
  readonly databaseFor: (request: Request) => Database;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
}

interface Visit {
  readonly source: ReturnType<typeof primat>;
  readonly database: Database;
  readonly pause: Surroundings["pause"];
}

/** The answers are described in docs/plan/plan.json, interface fraga-primat. Nothing is logged. */
export async function askPrimat(request: Request, { accessOf, key, databaseFor, fetch, pause }: Surroundings): Promise<Response> {
  const access = await accessOf(request);
  if (access !== "member") return new Response(null, { status: access === "signed-out" ? 401 : 403 });
  const question = readQuestion(await request.json().catch(() => null));
  if (!question) return new Response(null, { status: 400 });
  if (!key) return Response.json({ problem: "noKey" });
  const visit = { source: primat({ key, fetch }), database: databaseFor(request), pause };
  return Response.json(question === "wares" ? await searchWares(visit) : await findStores(visit, question.place));
}

type Question = "wares" | { readonly place: string };

function readQuestion(body: unknown): Question | undefined {
  const { place, wares } = Object(body);
  if (wares === true) return "wares";
  const trimmed = typeof place === "string" ? place.trim() : "";
  return /^.{1,100}$/u.test(trimmed) ? { place: trimmed } : undefined;
}

async function findStores({ source, database }: Visit, place: string) {
  let stores: Awaited<ReturnType<typeof source.storesNear>>;
  const problem = await visitPrimat(database, 0, async () => {
    stores = await source.storesNear(place);
  });
  if (problem) return { problem };
  return stores ? { stores } : { problem: "unknownPlace" };
}

/** Some of what is left. The app asks again until nothing is. */
async function searchWares(visit: Visit) {
  const { database } = visit;
  const todo = await database.waresToSearch(estimatedWares);
  let left = todo[0]?.left_to_search ?? 0;
  if (left === 0) return { left };
  const before = left;
  const problem = await visitPrimat(database, todo.length * rowsPerSearch, async () => {
    for await (const _ of savedSearches(visit, todo)) left -= 1;
    // Asking again would only give the same.
    if (left === before) throw new Error("no store answered");
  });
  return { left, ...(problem && { problem }) };
}

/** Gives each search when it is saved. */
async function* savedSearches({ source, database, pause }: Visit, todo: readonly WareToSearch[]) {
  const broken = new Set<string>();
  for (const next of todo) {
    const { ware, chain, store_id: storeId } = next;
    if (broken.has(`${chain}:${storeId}`)) continue;
    await pause();
    const hits = await source.search({ ware, chain, storeId }).catch(unlessRefused);
    if (hits) {
      // One at a time, since the rows are already paid for if the next one fails.
      await database.saveSearch(next, hits);
      yield next;
    } else broken.add(`${chain}:${storeId}`);
  }
}

/** A store that does not answer must not stop the others. A refusal is for all of them. */
function unlessRefused(error: unknown): undefined {
  if (error instanceof Refused) throw error;
}

/** Returns why the visit ended early. A refusal is saved, so that nobody tries to get past it. */
async function visitPrimat(database: Database, rows: number, visit: () => Promise<void>) {
  const claim = await database.claim(rows);
  if (claim !== "free") return claim;
  const failure = await visit().catch((error: unknown) => error ?? "failed");
  const refusedStatus = failure instanceof Refused ? failure.status : undefined;
  await database.release(refusedStatus);
  if (refusedStatus !== undefined) return "refused";
  return failure === undefined ? undefined : "failed";
}
