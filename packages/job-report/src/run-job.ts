import { type Job, jobs } from "./jobs.ts";
import { lineOf, type Result } from "./result.ts";

interface Question {
  readonly job: keyof typeof jobs;
  /** Such as "?only=waiting". */
  readonly query: string;
  readonly url: string;
  readonly key: string;
}

export interface Outcome {
  readonly line: string;
  readonly isFailed: boolean;
  /** Also has the answer when we have no words for it. */
  readonly log: string;
}

/** Longer than Supabase lets the functions run. */
const maxSeconds = 150;

/** A job that never gets done stops here, and goes on the next time. */
const maxRounds = 25;

type Fetch = (question: Request) => Promise<Response>;

/** Asks the function in Supabase to do the job, and says in words what it did. */
export async function runJob({ job, ...question }: Question, fetch: Fetch): Promise<Outcome> {
  const { unclear: title, resultOf } = jobs[job];
  const answer = await lastAnswer(jobs[job], question, fetch).catch(() => undefined);
  if (!answer) return outcomeOf({ state: "failed", title, reason: "Supabase svarade inte", action: "kör jobbet igen. Blir det rött då också, se i Supabase om projektet är pausat" });
  const result = resultOf(parsed(answer.text));
  // A red status is never good news, whatever it says.
  if (result && answer.isOk === (result.state !== "failed")) return outcomeOf(result);
  return outcomeOf({ state: "failed", title, reason: `oväntat svar (${answer.status})`, action: "be Claude titta. Hela svaret står i loggen" }, answer.text);
}

async function lastAnswer({ function: name, goesOn }: Job, { query, url, key }: Omit<Question, "job">, fetch: Fetch) {
  const ask = async () => {
    const response = await fetch(new Request(`${url}/functions/v1/${name}${query}`, { method: "POST", headers: { apikey: key }, signal: AbortSignal.timeout(maxSeconds * 1000) }));
    return { isOk: response.ok, status: response.status, text: await response.text() };
  };
  const isPart = ({ isOk, text }: Awaited<ReturnType<typeof ask>>) => isOk && goesOn?.(parsed(text));
  let answer = await ask();
  for (let round = 1; round < maxRounds && isPart(answer); round += 1) answer = await ask();
  return answer;
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** GitHub takes a line that starts with "::" as a command, so the answer is always one line with something before it. */
function outcomeOf(result: Result, answer?: string): Outcome {
  const line = lineOf(result);
  const isFailed = result.state === "failed";
  return { line, isFailed, log: [answer !== undefined && `Svaret: ${JSON.stringify(answer)}`, isFailed ? `::error::${line}` : line].filter(Boolean).join("\n") };
}
