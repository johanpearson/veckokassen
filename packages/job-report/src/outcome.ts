import { lineOf, type Result } from "./result.ts";

export interface Outcome {
  readonly line: string;
  readonly isFailed: boolean;
  /** Ends with the line. */
  readonly log: string;
}

/** GitHub takes a line that starts with "::" as a command, so each line before must start with something else. */
export function outcomeOf(result: Result, before: readonly string[] = []): Outcome {
  const line = lineOf(result);
  const isFailed = result.state === "failed";
  return { line, isFailed, log: [...before, isFailed ? `::error::${line}` : line].join("\n") };
}
