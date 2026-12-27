import { orAfter, supabase } from "../account/supabase";
import type { ListChange, OwnList } from "./own-list";
import { sendChange } from "./send-change";

const ownLists = () => supabase.from("lists");

export async function loadOwnLists(): Promise<readonly OwnList[] | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  // Without new tries, for the same reason as in loadMarks.
  const result = await orAfter(15, undefined, ownLists().select("id, name").retry(false).overrideTypes<OwnList[], { merge: false }>());
  return result?.data ?? "unreachable";
}

export const saveListChange = ({ id, name, isNew = false }: ListChange) =>
  sendChange(() => {
    if (name === undefined) return ownLists().delete().match({ id });
    // shortcut: when the first answer is lost, sending it again undoes what someone else did with the list meanwhile. Insert and rename apart if it ever happens.
    return isNew ? ownLists().upsert({ id, name }) : ownLists().update({ name }).match({ id });
  });
