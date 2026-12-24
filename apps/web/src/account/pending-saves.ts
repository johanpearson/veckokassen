import { orAfter } from "./supabase";

/** Keeps track of changes on their way to the database. */
export function pendingSaves() {
  let saving: Promise<unknown> = Promise.resolve();
  return {
    /** Wait for this before loading, or the answer could be from before a change that is already shown. */
    finished: () => saving,
    /** false when the database refused, or did not answer in time. The change can still have been saved. */
    async save(change: PromiseLike<{ error: unknown }>): Promise<boolean> {
      const saved = orAfter(15, undefined, change);
      saving = Promise.allSettled([saving, saved]);
      return (await saved)?.error === null;
    },
  };
}
