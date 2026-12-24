import { orAfter, supabase } from "../account/supabase";

const checkedItems = () => supabase.from("checked_items");

/** The quantity that each item had when it was checked. */
export type Checked = Readonly<Record<string, string>>;

export interface Check {
  readonly week: string;
  readonly item: string;
  /** undefined takes the check away. */
  readonly quantity?: string | undefined;
}

/** What the household has checked for the week. */
export async function loadChecked(week: string): Promise<Checked | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const asked = checkedItems().select("item, quantity").eq("week", week);
  const result = await orAfter(15, undefined, asked.overrideTypes<{ item: string; quantity: string }[], { merge: false }>());
  return result?.data ? Object.fromEntries(result.data.map(({ item, quantity }) => [item, quantity])) : "unreachable";
}

/** What the database answers when it understood the change and said no. Sending the same change again by ourselves would get the same answer. */
const refusals = new Set([400, 403, 409]);

export async function saveCheck({ week, item, quantity }: Check): Promise<"saved" | "refused" | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const change = quantity === undefined ? checkedItems().delete().match({ week, item }) : checkedItems().upsert({ week, item, quantity });
  // Stopped when we give up, or it could arrive after a later change of the same item.
  const result = await orAfter(15, undefined, change.abortSignal(AbortSignal.timeout(15_000)));
  if (result?.error === null) return "saved";
  return result && refusals.has(result.status) ? "refused" : "unreachable";
}
