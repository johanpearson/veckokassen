import { appendFileSync } from "node:fs";
import type { Outcome } from "./outcome.ts";

/** Shows the line in GitHub: in the log, in the summary and as the name of the next step, which GitHub's app shows in its list. */
export function publish({ line, isFailed, log }: Outcome): void {
  const { GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary } = process.env;
  console.log(log);
  if (output) appendFileSync(output, `result=${line}\n`);
  if (summary) appendFileSync(summary, `${line}\n\n`);
  if (isFailed) process.exitCode = 1;
}
