import { orAfter, supabase } from "../account/supabase";

const checkedItems = () => supabase.from("checked_items");

/** The quantity that each item had when it was marked. */
export type Quantities = Readonly<Record<string, string>>;

/** What the household has said about the week's items. An item is only in one of them. */
export interface Marks {
  readonly checked: Quantities;
  /** Phones can have lists from before it existed. */
  readonly atHome?: Quantities;
}

export interface Mark {
  readonly week: string;
  readonly item: string;
  /** undefined takes the mark away. */
  readonly quantity?: string | undefined;
  /** Already at home, instead of in the basket. */
  readonly isAtHome?: boolean;
}

interface Row {
  item: string;
  quantity: string;
  at_home: boolean;
}
const quantitiesIn = (rows: readonly Row[]): Quantities => Object.fromEntries(rows.map(({ item, quantity }) => [item, quantity]));

export async function loadMarks(week: string): Promise<Marks | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  // The list tries again by itself. The client's own tries would keep a new change waiting for 7 seconds.
  const asked = checkedItems().select("item, quantity, at_home").eq("week", week).retry(false);
  const result = await orAfter(15, undefined, asked.overrideTypes<Row[], { merge: false }>());
  if (!result?.data) return "unreachable";
  return { checked: quantitiesIn(result.data.filter((row) => !row.at_home)), atHome: quantitiesIn(result.data.filter((row) => row.at_home)) };
}

/** What the database answers when it understood the change and said no. Sending the same change again by ourselves would get the same answer. */
const refusals = new Set([400, 403, 409]);

export async function saveMark({ week, item, quantity, isAtHome = false }: Mark): Promise<"saved" | "refused" | "unreachable"> {
  if (!navigator.onLine) return "unreachable";
  const change = quantity === undefined ? checkedItems().delete().match({ week, item }) : checkedItems().upsert({ week, item, quantity, at_home: isAtHome });
  // Stopped when we give up, or it could arrive after a later change of the same item.
  const result = await orAfter(15, undefined, change.abortSignal(AbortSignal.timeout(15_000)));
  if (result?.error === null) return "saved";
  return result && refusals.has(result.status) ? "refused" : "unreachable";
}
