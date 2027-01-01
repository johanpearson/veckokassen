import { countsIn, problemIn } from "./answer.ts";
import type { Result } from "./result.ts";
import { askClaude } from "./words.ts";

const failed = { state: "failed", title: "Borttagna recept raderades inte" } as const;
const nextNight = `vänta till nästa natt. ${askClaude}`;

const problems = new Map<unknown, Result>([
  ["noKey", { ...failed, reason: "nyckeln till ReceptAPI saknas", action: "lägg in RECEPTAPI_KEY i Supabase, se steg 8 i docs/SETUP.md" }],
  ["refused", { ...failed, reason: "ReceptAPI har sagt nej", action: "kör inte jobbet igen. Följ steg 8 i docs/SETUP.md" }],
  ["busy", { ...failed, reason: "någon annan frågade ReceptAPI samtidigt", action: "kör jobbet igen om en stund" }],
  ["usedUp", { ...failed, reason: "dagens frågor till ReceptAPI är slut", action: nextNight }],
  ["failed", { ...failed, title: "Det är oklart om borttagna recept raderades", reason: "något gick fel på vägen", action: nextNight }],
]);

/** {} says that it was not time to ask. */
const isEmpty = (answer: unknown) => JSON.stringify(answer) === "{}";

/** The answers are in docs/plan/plan.json, interface job-borttagna. undefined for one that is not. */
export function removedResult(answer: unknown): Result | undefined {
  if (isEmpty(answer)) return { state: "done", title: "Inget att göra", reason: "ReceptAPI behöver bara frågas en gång i veckan, och bara när något därifrån är sparat" };
  const removed = countsIn(answer, "removed")?.removed;
  if (removed === 0) return { state: "done", title: "Inget att radera", reason: "ReceptAPI har inte tagit bort något som är sparat här" };
  return removed ? { state: "done", title: "Borttagna recept är raderade", reason: `${removed} recept` } : problems.get(problemIn(answer));
}
