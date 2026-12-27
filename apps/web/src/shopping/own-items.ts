import { orAfter, supabase } from "../account/supabase";
import { dayOf, type OwnChange, type OwnItem } from "./own-item";
import { sendChange } from "./send-change";

const ownItems = () => supabase.from("own_items");

/** Those on all lists. */
export async function loadOwnItems(): Promise<readonly OwnItem[] | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  // Without new tries, for the same reason as in loadMarks.
  const asked = ownItems().select("id, listId:list_id, text, place, markedOn:marked_on").or(`marked_on.is.null,marked_on.gte.${dayOf(new Date())}`).retry(false);
  const result = await orAfter(15, undefined, asked.overrideTypes<OwnItem[], { merge: false }>());
  return result?.data ?? "unreachable";
}

/** The whole row each time, so that a change that is sent again gives the same row. */
export const saveOwnChange = ({ id, item, isNew = false, purchase }: OwnChange) =>
  sendChange(() => (item ? ownItems().upsert({ id, list_id: item.listId ?? null, text: item.text, place: item.place, marked_on: item.markedOn, purchase: purchase ?? null }, { ignoreDuplicates: isNew }) : ownItems().delete().match({ id })));
