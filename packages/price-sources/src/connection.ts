export interface Connection {
  readonly key: string;
  readonly fetch: (request: Request) => Promise<Response>;
}

interface Question<T> {
  readonly path: string;
  readonly search?: Readonly<Record<string, string>>;
  readonly body?: object;
  readonly read: (answer: unknown) => T;
}

const wrongQuestion: readonly number[] = [400, 404, 422];

/** Primat answered, but not with what we asked for. */
export class Failed extends Error {
  constructor(readonly status: number) {
    super(`answered ${status}`);
  }

  /** The next one can still get an answer. */
  get isWrongQuestion() {
    return wrongQuestion.includes(this.status);
  }
}

/** Primat said no. Then nobody may ask again until Johan has looked at why, see docs/SETUP.md. */
export class Refused extends Failed {}

const isRefusal = (status: number) => status >= 400 && status < 500 && !wrongQuestion.includes(status);

/** Throws when the answer is not what we asked for. */
export async function ask<T>({ key, fetch }: Connection, { path, search, body, read }: Question<T>): Promise<T> {
  const headers = { authorization: `Bearer ${key}`, "user-agent": "Veckokassen/1.0 (a few prices for a family)", ...(body && { "content-type": "application/json" }) };
  // The key must not follow along to another address.
  const address = `https://primat.nu/api/v3/${path}${search ? `?${new URLSearchParams(search)}` : ""}`;
  const answer = await fetch(new Request(address, { headers, redirect: "error", ...(body && { method: "POST", body: JSON.stringify(body) }) }));
  if (isRefusal(answer.status)) throw new Refused(answer.status);
  if (!answer.ok) throw new Failed(answer.status);
  return read(await answer.json());
}
