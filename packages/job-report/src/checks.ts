import { listed } from "./listed.ts";
import { names, sentenceStart } from "./names.ts";
import { type Outcome, outcomeOf } from "./outcome.ts";
import { replacedResult } from "./replaced.ts";
import type { Result } from "./result.ts";
import { again, counted } from "./words.ts";

/** The steps in ci.yml that check something, by their ids there. */
const checks: Readonly<Record<string, string>> = { lint: "kodreglerna", types: "typerna", unit: "enhetstesterna", quality: "kodkvaliteten", tests: "testkörningen" };

export interface CheckedJob {
  readonly job: keyof typeof names;
  /** job.status in GitHub. It is "cancelled" when the time ran out too. */
  readonly status: string;
  readonly steps: Readonly<Record<string, { readonly outcome: string }>>;
  /** A newer push has taken over. */
  readonly isReplaced: boolean;
  /** From Playwright. 0 when the app or the database did not start. */
  readonly failedTests: number | undefined;
}

/** How one job in CI went. */
export const jobOutcome = (job: CheckedJob): Outcome => outcomeOf(jobResult(job));

function jobResult(job: CheckedJob): Result {
  const title = sentenceStart(names[job.job]);
  if (job.status === "success") return { state: "done", title: `${title} är gröna`, reason: "allt godkändes" };
  if (job.status !== "cancelled") return failedResult(title, job);
  return job.isReplaced ? replacedResult(title) : { state: "failed", title: `${title} avbröts`, reason: "tiden räckte inte, eller så stoppade någon dem", action: again };
}

function failedResult(title: string, job: CheckedJob): Result {
  const red = redChecks(job);
  if (red) return { state: "failed", title: `${title} är röda`, reason: `${red} godkändes inte`, action: "be Claude titta" };
  if (job.steps.tests?.outcome === "success") return { state: "failed", title: `Det är oklart hur det gick för ${names[job.job]}`, reason: "ett annat steg är rött", action: again };
  return { state: "failed", title: `${title} kom aldrig igång`, reason: "något före dem gick fel", action: again };
}

/** Empty when none of them had time to fail. */
function redChecks({ job, steps, failedTests = 0 }: CheckedJob): string {
  if (job === "web" || job === "webkit") return failedTests > 0 ? counted(failedTests, "test", "tester") : "";
  return listed(Object.entries(checks).flatMap(([id, name]) => (steps[id]?.outcome === "failure" ? [name] : [])));
}
