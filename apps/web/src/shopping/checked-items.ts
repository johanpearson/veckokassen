import { pendingSaves } from "../account/pending-saves";
import { orAfter, supabase } from "../account/supabase";

const checks = pendingSaves();

const checkedItems = () => supabase.from("checked_items");

/** The quantity that each item had when it was checked. */
export type Checked = ReadonlyMap<string, string>;

/** What the household has checked for the week. */
export async function loadChecked(week: string): Promise<Checked | "unreachable"> {
  await checks.finished();
  if (!navigator.onLine) return "unreachable";
  const asked = checkedItems().select("item, quantity").eq("week", week);
  const result = await orAfter(15, undefined, asked.overrideTypes<{ item: string; quantity: string }[], { merge: false }>());
  return result?.data ? new Map(result.data.map(({ item, quantity }) => [item, quantity])) : "unreachable";
}

export interface Check {
  readonly week: string;
  readonly item: string;
  /** undefined takes the check away. */
  readonly quantity: string | undefined;
}

export const saveCheck = ({ week, item, quantity }: Check): Promise<boolean> =>
  checks.save(quantity === undefined ? checkedItems().delete().match({ week, item }) : checkedItems().upsert({ week, item, quantity }));
