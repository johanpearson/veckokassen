import { type Chain, chains } from "./chains";
import type { ChainTrial } from "./matches";
import { type TrialError, tryPrimat } from "./try-primat";

export interface Outcome {
  readonly trials: readonly ChainTrial[];
  readonly error?: TrialError;
}

/** One store at a time. A refusal ends it for all of them, since they have the same key. An answer that could not be read does not. */
export async function tryStores(place: string, onNext: (chain: Chain) => void): Promise<Outcome> {
  const trials: ChainTrial[] = [];
  for (const chain of chains) {
    onNext(chain);
    const trial = await tryPrimat(place, chain);
    if (typeof trial === "string") return { trials, error: trial };
    trials.push({ ...trial, chain });
    if (trial.isUsedUp || trial.stopped?.status) break;
  }
  return { trials };
}
