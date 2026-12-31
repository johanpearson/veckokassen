import { answerOf, signedInAccount, supabase } from "../account/supabase";

/** What the person wants notices about, on every phone. */
export interface NoticeChoices {
  readonly offers: boolean;
  readonly list: boolean;
}

interface SavedNotices extends NoticeChoices {
  /** Only the person's own. */
  readonly phones: readonly { readonly endpoint: string }[];
}

/** undefined when the database did not answer, which is not the same as off. */
export async function savedNotices(): Promise<SavedNotices | undefined> {
  const asked = supabase.from("members").select("offers:wants_offers, list:wants_list, phones(endpoint)").eq("user_id", signedInAccount()).maybeSingle().overrideTypes<SavedNotices, { merge: false }>();
  return (await answerOf(asked)) ?? undefined;
}
