import { countsIn, problemIn } from "./answer.ts";
import type { Result } from "./result.ts";
import { askClaude, counted } from "./words.ts";

const waits = { state: "waits", title: "Sökningen fortsätter nästa kväll" } as const;
const failed = { state: "failed", title: "Sökningen stannade" } as const;

const problems = new Map<unknown, Result>([
  [undefined, { ...waits, reason: "allt hanns inte med" }],
  ["usedUp", { ...waits, reason: "dagens rader hos Primat är slut eller sparade till priserna" }],
  ["busy", { ...waits, reason: "någon annan frågade Primat samtidigt" }],
  ["noKey", { ...failed, reason: "nyckeln till Primat saknas", action: "lägg in PRIMAT_API_KEY i Supabase, se steg 9 i docs/SETUP.md" }],
  ["refused", { ...failed, reason: "Primat har sagt nej", action: "kör inte jobbet igen. Följ steg 9 i docs/SETUP.md" }],
  ["failed", { ...failed, reason: "något gick fel på vägen", action: `vänta till nästa kväll. ${askClaude}` }],
]);

const leftIn = (answer: unknown) => countsIn(answer, "left")?.left;

/** Each answer is for a few searches. */
export const hasMoreToSearch = (answer: unknown) => problemIn(answer) === undefined && Boolean(leftIn(answer));

/** The answers are in docs/plan/plan.json, interface job-varor. undefined for one that is not. */
export function searchResult(answer: unknown): Result | undefined {
  const left = leftIn(answer);
  if (left === 0) return { state: "done", title: "Alla varor är sökta", reason: "ingen sökning är kvar" };
  const known = problems.get(problemIn(answer));
  return known && left ? { ...known, more: `${counted(left, "sökning", "sökningar")} är kvar` } : undefined;
}
