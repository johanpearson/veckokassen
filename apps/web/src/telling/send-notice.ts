import { orAfter, supabase } from "../account/supabase";
import { sendWaiting } from "../shopping/sync-list";
import type { tellTexts } from "./tell.texts";

export interface Notice {
  /** null is Mat. */
  readonly listId: string | null;
  /** null is everyone else. */
  readonly memberId: string | null;
  readonly text: string;
}
/** The ids of those who got it, or why nobody did. */
export type Told = { readonly reached: readonly string[] } | { readonly problem: keyof typeof tellTexts.problems };

interface Answer {
  readonly reached?: readonly string[];
  readonly problem?: "noKey" | "tooMany" | "failed";
}

async function ask(notice: Notice): Promise<Told> {
  const result = await orAfter(30, undefined, supabase.functions.invoke<Answer>("meddela-listan", { body: notice }));
  // Without any answer it can have been sent.
  if (!result?.response) return { problem: "unsure" };
  const { reached = [], problem } = result.data ?? {};
  if (reached.length > 0) return { reached };
  return { problem: problem === "tooMany" ? problem : "failed" };
}

/** Never tried again by itself, since it would come when nobody expects it. */
export async function sendNotice(notice: Notice): Promise<Told> {
  if (!navigator.onLine) return { problem: "offline" };
  // First what it is about, so that it is there when they open the list.
  const sent = await orAfter(15, "unreachable", sendWaiting());
  return sent === "unreachable" ? { problem: sent } : ask(notice);
}
