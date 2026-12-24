export interface Connection {
  readonly key: string;
  readonly fetch: (request: Request) => Promise<Response>;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
}

export class Stopped extends Error {
  constructor(readonly status: number | null) {
    super("stopped");
  }
}

/** One call at a time. Throws on the first answer that is not a success. */
export function receptApi({ key, fetch, pause }: Connection) {
  const headers = { "x-api-key": key, "user-agent": "Veckokassen/1.0 (a few recipes, asked for by a person)" };
  /** remaining is today's calls, and null when the answer does not say. */
  const usage: { calls: number; remaining: number | null } = { calls: 0, remaining: null };

  async function ask<T>(path: string, read: (body: ReturnType<typeof Object>) => T): Promise<T> {
    if (usage.calls > 0) await pause();
    usage.calls += 1;
    usage.remaining = null;
    const answer = await fetch(new Request(`https://receptapi.se/api/v1${path}`, { headers, redirect: "error" }));
    const remaining = answer.headers.get("x-ratelimit-remaining");
    if (remaining !== null) usage.remaining = Number(remaining);
    if (!answer.ok) throw new Stopped(answer.status);
    return read(Object(await answer.json()));
  }
  return { ask, usage };
}
