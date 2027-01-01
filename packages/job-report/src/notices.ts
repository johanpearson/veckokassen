import { countsIn, problemIn } from "./answer.ts";
import type { Result } from "./result.ts";
import { askClaude, counted } from "./words.ts";

/** The answers are in docs/plan/plan.json, interface job-notiser. undefined for one that is not. */
export function noticesResult(answer: unknown): Result | undefined {
  const problem = problemIn(answer);
  if (problem === "noKey") return { state: "failed", title: "Notiserna skickades inte", reason: "nyckeln för notiser saknas", action: "lägg in PUSH_KEY i Supabase, se steg 10 i docs/SETUP.md" };
  const counts = countsIn(answer, "sent", "removed", "failed");
  const isKnown = problem === undefined || problem === "failed";
  return counts && isKnown ? sentResult(counts) : undefined;
}

function sentResult({ sent, removed, failed }: Readonly<Record<"sent" | "removed" | "failed", number>>): Result {
  const reached = `${counted(sent, "mobil", "mobiler")} fick en notis`;
  const more = removed > 0 ? `${counted(removed, "gammal adress", "gamla adresser")} togs bort` : undefined;
  if (failed > 0) return { state: "failed", title: "Notiserna gick inte hela vägen", reason: `det gick fel för ${counted(failed, "mobil", "mobiler")}`, more: [reached, more].filter(Boolean).join(". "), action: `vänta till nästa gång. ${askClaude}` };
  if (sent > 0) return { state: "done", title: "Notiser skickade", reason: reached, more };
  return { state: "done", title: "Inga notiser skickade", reason: "ingen mobil fick något nytt", more };
}
