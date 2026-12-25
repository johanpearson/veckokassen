import type { ShoppingItem } from "@veckokassen/domain";
import { signedInAccount } from "../account/supabase";
import type { Check, Marks, Quantities } from "./checked-items";

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
// Change the name when the shape of Saved changes, because phones have the old shape.
const storageKey = "veckokassen-list";

/** A week's list as it was when it was fetched. */
export interface FetchedList extends Marks {
  readonly fetchedAt: number;
  readonly items: readonly ShoppingItem[];
}

interface Saved {
  readonly account: string;
  readonly lists: Readonly<Record<string, FetchedList>>;
  /** Changes that the database does not have yet, at most one for each item. */
  readonly waiting: readonly Check[];
}

const nothing: Saved = { account: "", lists: {}, waiting: [] };

const read = (): Saved => JSON.parse(localStorage.getItem(storageKey) ?? "null") ?? nothing;

let saved = read();
const listeners = new Set<() => void>();

const show = (next: Saved) => {
  saved = next;
  for (const listener of listeners) listener();
};

// The app can also be open in another tab.
addEventListener("storage", ({ key }) => {
  if (key === storageKey || key === null) show(read());
});

/** What this phone knows. Empty for everyone but the account that saved it. */
export const phoneList = (): Saved => (saved.account === signedInAccount() ? saved : nothing);

/** For React. */
export function listenToPhoneList(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function save(change: Partial<Saved>) {
  const account = signedInAccount();
  // An answer can arrive after the sign-out.
  if (!account) return;
  const next = { ...phoneList(), ...change, account };
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // shortcut: with a full storage the list works until the app is closed, tell the person if it ever happens.
  }
  show(next);
}

/** Only two weeks can be opened, this one and the next. */
export const keepList = (week: string, list: FetchedList) =>
  save({ lists: Object.fromEntries(Object.entries({ ...phoneList().lists, [week]: list }).sort().slice(-2)) });

/** When the account signs out. */
export function forgetPhoneList() {
  localStorage.removeItem(storageKey);
  show(nothing);
}

function without(item: string, quantities: Quantities = {}): Quantities {
  const { [item]: _before, ...others } = quantities;
  return others;
}

function withCheck(marks: Marks, { item, quantity, isAtHome }: Check): Required<Marks> {
  const others = { checked: without(item, marks.checked), atHome: without(item, marks.atHome) };
  if (quantity === undefined) return others;
  const place = isAtHome ? "atHome" : "checked";
  return { ...others, [place]: { ...others[place], [item]: quantity } };
}

const isSameItem = (a: Check, b: Check) => a.week === b.week && a.item === b.item;
const isSameMark = (a: Check, b: Check) => a.quantity === b.quantity && a.isAtHome === b.isAtHome;

export const addWaiting = (check: Check) => save({ waiting: [...phoneList().waiting.filter((other) => !isSameItem(other, check)), check] });

/** The database has answered. The same item can have been changed again while we waited. */
export function settle(check: Check, isSaved: boolean) {
  const { lists, waiting } = phoneList();
  const list = lists[check.week];
  save({
    waiting: waiting.filter((other) => !isSameItem(other, check) || !isSameMark(other, check)),
    ...(isSaved && list && { lists: { ...lists, [check.week]: { ...list, ...withCheck(list, check) } } }),
  });
}

/** With the changes that wait to be sent. */
export const marksNow = ({ lists, waiting }: Saved, week: string): Marks =>
  waiting.filter((check) => check.week === week).reduce<Marks>(withCheck, lists[week] ?? { checked: {} });
