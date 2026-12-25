import { type Connection, primat } from "@veckokassen/price-sources";
import type { Access } from "../_shared/access.ts";
import type { Database } from "../_shared/primat-database.ts";
import { searchWares, type Visit, visitPrimat } from "../_shared/search-wares.ts";

export interface Surroundings extends Omit<Connection, "key"> {
  readonly accessOf: (request: Request) => Promise<Access>;
  readonly key: string | undefined;
  readonly databaseFor: (request: Request) => Database;
  readonly pause: Visit["pause"];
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
