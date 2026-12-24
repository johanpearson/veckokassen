export interface Connection {
  readonly key: string;
  readonly fetch: (request: Request) => Promise<Response>;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
}

export class Stopped extends Error {
  constructor(readonly status: number) {
    super("stopped");
  }
}

/** One call at a time. Throws on the first answer that is not a success. */
export function primat({ key, fetch, pause }: Connection) {
  const headers = { authorization: `Bearer ${key}`, "user-agent": "Veckokassen/1.0 (a few prices, asked for by a person)" };
  const count = { calls: 0 };

  async function ask<T>(path: string, question: Record<string, string>, read: (answer: unknown) => T): Promise<T> {
    if (count.calls > 0) await pause();
    count.calls += 1;
    const answer = await fetch(new Request(`https://primat.nu/api/v3/${path}?${new URLSearchParams(question)}`, { headers, redirect: "error" }));
    if (!answer.ok) throw new Stopped(answer.status);
    return read(await answer.json());
  }
  return { ask, count };
}
