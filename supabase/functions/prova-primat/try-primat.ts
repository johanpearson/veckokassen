import type { Access } from "../_shared/access.ts";
import { type Connection, primat, Stopped } from "./ask-primat.ts";
import { readProducts, readStore, readUsage, record, text } from "./read-answer.ts";
import { wares } from "./wares.ts";

export interface Surroundings extends Omit<Connection, "key"> {
  readonly accessOf: (request: Request) => Promise<Access>;
  readonly key: string | undefined;
}

interface Question {
  readonly place: string;
  readonly chain: string;
}

const chains = ["ica", "citygross", "lidl"];
const rowsPerSearch = 8;
/** Also when someone starts the trial again the same day. */
const mostRows = 500;

/** The trial in issue 78, for one store at a time. Nothing is saved or logged. */
export async function tryPrimat(request: Request, { accessOf, key, ...connection }: Surroundings): Promise<Response> {
  const access = await accessOf(request);
  if (access !== "member") return new Response(null, { status: access === "signed-out" ? 401 : 403 });
  const question = readQuestion(await request.json().catch(() => null));
  if (!question) return new Response(null, { status: 400 });
  if (!key) return new Response(null, { status: 501 });
  const sample = await fetchSample(question, { ...connection, key });
  // Primat does not know the place. That is the only call that can be made again.
  return sample.calls === 1 && sample.stopped?.status === 404 ? new Response(null, { status: 422 }) : Response.json(sample);
}

function readQuestion(body: unknown): Question | undefined {
  try {
    const { place, chain } = record(body);
    const question = { place: text(place).trim(), chain: text(chain) };
    return /^.{1,100}$/.test(question.place) && chains.includes(question.chain) ? question : undefined;
  } catch {
    return undefined;
  }
}

/** The first answer that is not a success ends it, so that we never try to get past a refusal. */
async function fetchSample({ place, chain }: Question, connection: Connection) {
  const { ask, count } = primat(connection);
  const sample = {
    store: null as ReturnType<ReturnType<typeof readStore>>,
    isUsedUp: false,
    found: Array<{ ware: string; products: ReturnType<typeof readProducts> }>(),
    usage: null as ReturnType<typeof readUsage> | null,
  };
  try {
    sample.store = await ask("stores/resolve", { place }, readStore(chain));
    if (sample.store) {
      sample.usage = await ask("me", {}, readUsage);
      sample.isUsedUp = sample.usage.rowsToday + wares.length * rowsPerSearch > mostRows;
    }
    if (sample.store && !sample.isUsedUp) {
      for (const ware of wares) sample.found.push({ ware, products: await ask("products", { q: ware, stores: sample.store.key, limit: String(rowsPerSearch) }, readProducts) });
      sample.usage = await ask("me", {}, readUsage);
    }
  } catch (error) {
    return { ...sample, ...count, stopped: { status: error instanceof Stopped ? error.status : null } };
  }
  return { ...sample, ...count, stopped: null };
}
