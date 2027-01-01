import { countsIn, problemIn } from "./answer.ts";
import type { Result } from "./result.ts";
import { askClaude, counted } from "./words.ts";

const failed = { state: "failed", title: "Priserna hämtades inte" } as const;

const problems = new Map<unknown, Result>([
  ["usedUp", { state: "waits", title: "Prishämtningen fortsätter en annan dag", reason: "dagens rader hos Primat är slut" }],
  ["noKey", { ...failed, reason: "nyckeln till Primat saknas", action: "lägg in PRIMAT_API_KEY i Supabase, se steg 9 i docs/SETUP.md" }],
  ["refused", { ...failed, reason: "Primat har sagt nej", action: "kör inte jobbet igen. Följ steg 9 i docs/SETUP.md" }],
  ["busy", { ...failed, reason: "någon annan frågade Primat samtidigt", action: "kör jobbet igen om en stund" }],
  ["failed", { ...failed, reason: "något gick fel på vägen", action: `kör jobbet igen. ${askClaude}` }],
]);

type Stores = Readonly<Record<"saved" | "failed" | "waiting", number>>;

/** The answers are in docs/plan/plan.json, interface job-priser. undefined for one that is not. */
export function pricesResult(answer: unknown): Result | undefined {
  const stores = countsIn(answer, "saved", "failed", "waiting");
  const problem = problemIn(answer);
  if (problem === undefined) return stores && doneResult(stores);
  const known = problems.get(problem);
  if (!known || !stores) return known;
  // A refusal matters more than a broken store.
  return withStores(problem === "failed" && stores.failed > 0 ? { ...known, reason: `det gick fel för ${counted(stores.failed, "butik", "butiker")}` } : known, stores);
}

const savedIn = ({ saved }: Stores) => counted(saved, "butik sparad", "butiker sparade");

const doneResult = (stores: Stores): Result =>
  stores.saved > 0 ? { state: "done", title: "Priser hämtade", reason: `${savedIn(stores)}, ${stores.waiting || "ingen"} väntar` } : { state: "done", title: "Inga priser att hämta", reason: "ingen butik stod på tur" };

/** What was saved before the problem is kept. A store can be both saved and broken, when only its campaigns are missing. */
function withStores(problem: Result, stores: Stores): Result {
  const isPartly = problem.state === "failed" && stores.saved > 0;
  return {
    ...problem,
    title: isPartly ? "Alla priser kom inte med" : problem.title,
    more: stores.waiting > 0 ? `${savedIn(stores)}, ${stores.waiting} väntar på kampanjer` : savedIn(stores),
  };
}
