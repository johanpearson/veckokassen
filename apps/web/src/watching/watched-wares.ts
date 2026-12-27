import { answerOf, orAfter, supabase } from "../account/supabase";

export interface WatchedWare {
  /** As on the list. */
  readonly ware: string;
  /** null: all brands. */
  readonly onlyBrand: string | null;
}
/** "full" when the household has as many as docs/sources/primat.md allows. */
export type Saved = "saved" | "full" | "failed";

const table = () => supabase.from("watched_wares");

/** undefined when we can't reach them. */
export const loadWatched = () => answerOf(table().select("ware, onlyBrand:only_brand").order("ware").overrideTypes<WatchedWare[], { merge: false }>());

/** What the database's check answers, see watched_wares. */
const isFull = 23_514;

export async function savedBy(change: PromiseLike<{ readonly error: { readonly code: string } | null }>): Promise<Saved> {
  if (!navigator.onLine) return "failed";
  const answer = await orAfter(15, undefined, change);
  if (answer?.error === null) return "saved";
  return Number(answer?.error.code) === isFull ? "full" : "failed";
}

/** One that is watched already stays as it is. */
export const watchWare = ({ ware, onlyBrand }: WatchedWare) => savedBy(table().upsert({ ware, only_brand: onlyBrand }, { ignoreDuplicates: true }));
export const saveBrand = ({ ware, onlyBrand }: WatchedWare) => savedBy(table().update({ only_brand: onlyBrand }).eq("ware", ware));
export const stopWatching = ({ ware }: WatchedWare) => savedBy(table().delete().eq("ware", ware));
