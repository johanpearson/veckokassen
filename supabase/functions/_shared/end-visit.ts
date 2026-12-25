import { Refused, UsedUp } from "@veckokassen/recipe-sources";
import type { Release } from "./release.ts";

/** Returns why the visit failed. A refusal is saved, so that nobody tries to get past it. */
export async function endFailedVisit(error: unknown, release: Release) {
  if (error instanceof Refused) return release({ refusedStatus: error.status }).then(() => "refused" as const);
  if (error instanceof UsedUp) return release({ isUsedUp: true }).then(() => "usedUp" as const);
  return release({}).then(() => "failed" as const);
}
