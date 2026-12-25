import type { Exclusions } from "@veckokassen/domain";
import { oneAtATime } from "../account/in-turn";
import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";

/** An allergy or a dislike, as the database has it. */
export type ExcludedWare = { readonly kind: "allergy"; readonly name: Exclusions["allergies"][number] } | { readonly kind: "dislike"; readonly name: string };

export interface ExclusionChange {
  readonly ware: ExcludedWare;
  readonly isExcluded: boolean;
}

export interface LoadedExclusions extends Exclusions {
  /** A change on this phone was not saved. The person can have left the screen before that was known. */
  readonly isChangeLost: boolean;
}

const inTurn = oneAtATime();
/** The changes that were not saved. */
const lost = new Set<string>();
export const forgetLostChanges = () => lost.clear();

const table = () => supabase.from("exclusions");

async function askForExclusions(): Promise<LoadedExclusions | "unreachable"> {
  const wares = await answerOf(table().select("kind, name").order("name").abortSignal(timeLimit()).overrideTypes<ExcludedWare[], { merge: false }>());
  if (!wares) return "unreachable";
  return {
    allergies: wares.flatMap((ware) => (ware.kind === "allergy" ? [ware.name] : [])),
    dislikes: wares.flatMap((ware) => (ware.kind === "dislike" ? [ware.name] : [])),
    isChangeLost: lost.size > 0,
  };
}

/** Only the answer can have been lost. Then the change is there after all. */
async function isThere({ ware: { kind, name }, isExcluded }: ExclusionChange): Promise<boolean> {
  const loaded = await askForExclusions();
  if (loaded === "unreachable") return false;
  const names: readonly string[] = kind === "allergy" ? loaded.allergies : loaded.dislikes;
  return names.includes(name) === isExcluded;
}

/** What the household leaves out, in every week. In alphabetical order. */
export const loadExclusions = () => inTurn(askForExclusions);

/** false when the change was not saved. */
export const saveExclusion = (change: ExclusionChange): Promise<boolean> =>
  inTurn(async () => {
    const { kind, name } = change.ware;
    const row = { kind, name };
    const asked = change.isExcluded ? table().upsert(row, { ignoreDuplicates: true }) : table().delete().match(row);
    const { error } = await asked.abortSignal(timeLimit());
    const isSaved = !error || (await isThere(change));
    if (isSaved) lost.delete(`${kind} ${name}`);
    else lost.add(`${kind} ${name}`);
    return isSaved;
  });
