import { orAfter } from "../account/supabase";

export type Answer = "saved" | "refused" | "unreachable";

interface Change {
  abortSignal(signal: AbortSignal): PromiseLike<{ readonly error: unknown; readonly status: number }>;
}

/** What the database answers when it understood the change and said no. Sending the same change again by ourselves would get the same answer. */
const refusals = new Set([400, 403, 409]);

export async function sendChange(change: () => Change): Promise<Answer> {
  if (!navigator.onLine) return "unreachable";
  // Stopped when we give up, or it could arrive after a later change of the same item.
  const result = await orAfter(15, undefined, change().abortSignal(AbortSignal.timeout(15_000)));
  if (result?.error === null) return "saved";
  return result && refusals.has(result.status) ? "refused" : "unreachable";
}
