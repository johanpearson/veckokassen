import { listed } from "./listed.ts";
import { names } from "./names.ts";
import { type Outcome, outcomeOf } from "./outcome.ts";
import { replacedResult } from "./replaced.ts";
import type { Result } from "./result.ts";
import { again } from "./words.ts";

interface AllParts {
  /** needs in GitHub. */
  readonly needs: Readonly<Record<string, { readonly result: string }>>;
  /** job.status in GitHub. */
  readonly status: string;
  /** A newer push has taken over. */
  readonly isReplaced: boolean;
}

/** How all of CI went. The log lists the parts. */
export function partsOutcome({ needs, status, isReplaced }: AllParts): Outcome {
  const parts = Object.entries(names).map(([job, name]) => ({ name, isGreen: needs[job]?.result === "success" }));
  const red = parts.filter(({ isGreen }) => !isGreen).map(({ name }) => name);
  const isCancelled = Object.values(needs).some(({ result }) => result === "cancelled");
  const list = parts.map(({ name, isGreen }) => `${isGreen ? "✅" : "❌"} ${name}`);
  return outcomeOf(isReplaced && isCancelled ? replacedResult("Testerna") : allResult(red, status), list);
}

function allResult(red: readonly string[], status: string): Result {
  if (red.length === 0 && status === "success") return { state: "done", title: "Allt är grönt", reason: `alla ${Object.keys(names).length} delar godkändes` };
  if (red.length === 0) return { state: "failed", title: "Det är oklart hur det gick", reason: "alla delar är gröna men slutkontrollen är röd", action: again };
  return { state: "failed", title: "Allt är inte grönt", reason: `${listed(red)} blev inte gröna`, action: "öppna den röda delen. Där står vad som hände" };
}
