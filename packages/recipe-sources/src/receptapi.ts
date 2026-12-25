import type { CountedType } from "@veckokassen/domain";
import { type OnlineRecipe, readList, readOnlineRecipe, readRemoved } from "./receptapi-answer.ts";

export interface Connection {
  readonly key: string;
  readonly fetch: (request: Request) => Promise<Response>;
}

/** ReceptAPI said no. Then nobody may ask again until Johan has looked at why, see docs/SETUP.md. */
export class Refused extends Error {
  constructor(readonly status: number) {
    super(`answered ${status}`);
  }
}

/** There are no more calls today. */
export class UsedUp extends Error {}

/** One ware for each kind of food, since ReceptAPI cannot search for a kind. Those for beef and pork are free text. */
// shortcut: always the same ware, so the fish is salmon. Take turns with others when the family has seen them all.
const searches: Readonly<Record<CountedType, readonly [string, string]>> = {
  fisk: ["ingredient", "lax"],
  vego: ["tag", "vegetariskt"],
  kyckling: ["ingredient", "kyckling"],
  nöt: ["q", "nötfärs"],
  fläsk: ["q", "fläskfilé"],
};

function failureOf({ status, headers }: Response): Error {
  // Without the header it is the site's own guard against robots, see docs/sources/receptapi.md.
  if (status === 429 && headers.has("x-ratelimit-remaining")) return new UsedUp();
  return status >= 400 && status < 500 ? new Refused(status) : new Error(`answered ${status}`);
}

const gone: readonly number[] = [404, 410];

/** undefined when the recipe is not there. */
async function ask({ key, fetch }: Connection, path: string): Promise<unknown> {
  const headers = { "x-api-key": key, "user-agent": "Veckokassen/1.0 (a few recipes, when a family plans its week)" };
  // The key must not follow along to another address.
  const answer = await fetch(new Request(`https://receptapi.se/api/v1/recipes${path}`, { headers, redirect: "error" }));
  if (gone.includes(answer.status)) return undefined;
  if (!answer.ok) throw failureOf(answer);
  return answer.json();
}

/** 400 and 422 mean that we asked in the wrong way. That must not close the source, since the other questions still work. */
function unlessMisunderstood(error: unknown): never {
  if (error instanceof Refused && [400, 422].includes(error.status)) throw new Error(error.message);
  throw error;
}

interface Removals {
  /** A day, "2026-12-18". */
  readonly since: string;
  /** How many we already have. */
  readonly offset: number;
}

const mostRemovals = 1000;

/** The only place that knows ReceptAPI's addresses. Each question is one call of the day's 100. */
export const receptApi = (connection: Connection) => ({
  /** The slugs of the recipes that are worth fetching. */
  search: async (type: CountedType): Promise<readonly string[]> => readList(await ask(connection, `?${new URLSearchParams([["category", "huvudratt"], [...searches[type]], ["limit", "100"]])}`)),
  /** undefined when it has been removed or cannot be used. */
  recipe: async (slug: string): Promise<OnlineRecipe | undefined> => readOnlineRecipe(await ask(connection, `/${encodeURIComponent(slug)}`)),
  /** The slugs of the recipes that have been removed, the oldest first. Ask again until isLast. */
  removed: async ({ since, offset }: Removals) => {
    const asked = new URLSearchParams({ since: `${since}T00:00:00Z`, limit: `${mostRemovals}`, offset: `${offset}` });
    return readRemoved(await ask(connection, `/removed?${asked}`).catch(unlessMisunderstood), { offset, limit: mostRemovals });
  },
});
