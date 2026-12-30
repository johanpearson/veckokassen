import type { ShoppingItem } from "@veckokassen/domain";
import { signedInAccount } from "../account/supabase";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { CodeChange, KnownCodes } from "./barcodes";
import type { ListPrices } from "./list-stores";
import { type Mark, type Marks, placeOf, type Quantities } from "./checked-items";
import type { OwnChange, OwnItem } from "./own-item";
import type { Other } from "../telling/others";
import { type Untold, withUntold } from "./untold";
import { type ListChange, type OwnList, withListChanges } from "./own-list";

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
// Phones have the old shape when the shape of Saved changes. Make a new field optional, or change the name and lose what waits to be sent.
const storageKey = "veckokassen-list";

export interface DishOnPhone extends SavedRecipe {
  /** 1 is Monday. null when the week has more dishes than days. Phones can have dishes from before it existed. */
  readonly day?: number | null | undefined;
  /** What somebody has chosen for the dish. Phones can have dishes from before it existed. */
  readonly lunchboxes?: number | undefined;
}

/** A week's list as it was when it was fetched, with the prices from then. Phones can have lists from before the prices existed. */
export interface FetchedList extends Marks, Partial<ListPrices> {
  readonly fetchedAt: number;
  /** For the whole week. */
  readonly items: readonly ShoppingItem[];
  /** What is needed from each day and on, Monday first. Phones can have lists from before it existed. */
  readonly itemsFromDay?: readonly (readonly ShoppingItem[])[];
  /** How many the household wants for the week. Phones can have lists from before it existed. */
  readonly lunchboxes?: number;
  /** Not in the items. Phones can have lists from before it existed. */
  readonly lunchboxesWithoutDish?: number;
  /** In kronor, when the household has one. Phones can have lists from before it existed. */
  readonly budget?: number;
  /** What the dish on the weekend needs, when it may cost more than the budget says. Phones can have lists from before it existed. */
  readonly dearerItems?: readonly ShoppingItem[];
  /** The week's recipes, in the order of the days. Phones can have lists from before it existed. */
  readonly dishes?: readonly DishOnPhone[];
  /** The dishes have changed on this phone since the items were fetched. */
  readonly isBeforeDishes?: boolean;
  /** A recipe from ReceptAPI is in the week. Phones can have lists from before it existed. */
  readonly hasReceptApi?: boolean;
  /** The wares to ask about. Phones can have lists from before it existed. */
  readonly usuallyAtHome?: readonly string[];
}

interface Saved {
  readonly account: string;
  readonly lists: Readonly<Record<string, FetchedList>>;
  /** Changes that the database does not have yet, at most one for each item. */
  readonly waiting: readonly Mark[];
  /** What the household has written. Phones can lack it, from before it existed. */
  readonly own?: readonly OwnItem[];
  /** Changes of it that the database does not have yet, at most one for each item. */
  readonly waitingOwn?: readonly OwnChange[];
  /** The lists besides Mat, and changes of them that the database does not have yet, at most one for each list. Phones can lack them, from before they existed. */
  readonly ownLists?: readonly OwnList[];
  readonly waitingLists?: readonly ListChange[];
  /** What the barcodes are, and what someone has said about them that the database does not have yet, at most once for each code. Phones can lack them, from before they existed. */
  readonly codes?: KnownCodes;
  readonly waitingCodes?: readonly CodeChange[];
  /** What the person has not told the others about, and who they were when we last asked. Phones can lack them, from before they existed. */
  readonly untold?: readonly Untold[];
  readonly others?: readonly Other[];
  /** The id of the one that was shown last. undefined is Mat. */
  readonly shownList?: string | undefined;
  /** For each week, the wares that somebody has been asked about on this phone. Phones can lack it, from before it existed. */
  readonly askedAtHome?: Readonly<Record<string, readonly string[]>>;
  /** The week, day and dish that somebody has last said was made, on this phone. Phones can lack it, from before it existed. */
  readonly eatenDish?: string;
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

/** Until the app starts again, which it does when the account joins a household. */
let isWithoutHousehold = false;

export function save(change: Partial<Saved>) {
  const account = signedInAccount();
  // An answer can arrive after the sign-out, or after the phone has forgotten the household.
  if (!account || isWithoutHousehold) return;
  const next = { ...phoneList(), ...change, account };
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // shortcut: with a full storage the list works until the app is closed, tell the person if it ever happens.
  }
  show(next);
}

/** Only two weeks can be opened, this one and the next. */
const latestTwo = <T>(weeks: Readonly<Record<string, T>>): Readonly<Record<string, T>> => Object.fromEntries(Object.entries(weeks).sort(([a], [b]) => a.localeCompare(b)).slice(-2));

export const keepList = (week: string, list: FetchedList) => save({ lists: latestTwo({ ...phoneList().lists, [week]: list }) });

/** Whatever the answer was, nobody is asked again that week. */
export function keepAsked(week: string, wares: readonly string[]) {
  const { askedAtHome = {} } = phoneList();
  save({ askedAtHome: latestTwo({ ...askedAtHome, [week]: [...(askedAtHome[week] ?? []), ...wares] }) });
}

export const keepOwn = (own: Required<Pick<Saved, "own" | "ownLists">>) => save(own);

export const keepEaten = (eatenDish: string) => save({ eatenDish });

/** undefined is Mat. */
export const showList = (id: string | undefined) => save({ shownList: id });
export const showMat = () => showList(undefined);

/** When the account signs out. */
export function forgetPhoneList() {
  localStorage.removeItem(storageKey);
  show(nothing);
}

/** When the account has no household. What is being fetched is not saved either. */
export function closePhoneList() {
  isWithoutHousehold = true;
  forgetPhoneList();
}

function without(item: string, quantities: Quantities = {}): Quantities {
  const { [item]: _before, ...others } = quantities;
  return others;
}

function withMark(marks: Marks, mark: Mark): Required<Marks> {
  const { item, quantity } = mark;
  const others = { checked: without(item, marks.checked), atHome: without(item, marks.atHome), removed: without(item, marks.removed) };
  if (quantity === undefined) return others;
  const place = placeOf(mark);
  return { ...others, [place]: { ...others[place], [item]: quantity } };
}

const isSameItem = (a: Mark, b: Mark) => a.week === b.week && a.item === b.item;

export const addWaiting = (mark: Mark) => save({ waiting: [...phoneList().waiting.filter((other) => !isSameItem(other, mark)), mark] });

/** The database has answered. The same item can have been changed again while we waited. */
export function settle(mark: Mark, isSaved: boolean) {
  const { lists, waiting } = phoneList();
  const list = lists[mark.week];
  save({
    waiting: waiting.filter((other) => JSON.stringify(other) !== JSON.stringify(mark)),
    ...(isSaved && list && { lists: { ...lists, [mark.week]: { ...list, ...withMark(list, mark) } } }),
  });
}

/** With the changes that wait to be sent. */
export const marksNow = ({ lists, waiting }: Saved, week: string): Marks => withWaiting(lists[week] ?? { checked: {} }, waiting.filter((mark) => mark.week === week));
export const withWaiting = (marks: Marks, waiting: readonly Mark[]): Marks => waiting.reduce<Marks>(withMark, marks);

const withOwnChange = (own: readonly OwnItem[], { id, item }: OwnChange): readonly OwnItem[] => [...own.filter((other) => other.id !== id), ...(item ? [item] : [])];

export function addWaitingOwn(change: OwnChange) {
  const { waitingOwn = [], untold = [] } = phoneList();
  save({ waitingOwn: [...waitingOwn.filter(({ id }) => id !== change.id), change], untold: withUntold({ own: ownNow(phoneList()), untold }, change) });
}

export const keepOthers = (others: readonly Other[]) => save({ others });
export const forgetTold = (told: readonly Untold[]) => save({ untold: (phoneList().untold ?? []).filter(({ id }) => !told.some((other) => other.id === id)) });

/** The database has answered. The same item can have been changed again while we waited. */
export function settleOwn(change: OwnChange, isSaved: boolean) {
  const { own = [], waitingOwn = [] } = phoneList();
  save({ waitingOwn: waitingOwn.filter((other) => JSON.stringify(other) !== JSON.stringify(change)), ...(isSaved && { own: withOwnChange(own, change) }) });
}

/** With the changes that wait to be sent. */
export const ownNow = ({ own = [], waitingOwn = [] }: Saved) => waitingOwn.reduce(withOwnChange, own);

export function addWaitingList(change: ListChange) {
  const { waitingLists = [], waitingOwn = [] } = phoneList();
  const before = waitingLists.find(({ id }) => id === change.id);
  const isRemoved = change.name === undefined;
  save({
    // A list that is given a new name before it has been sent is still new.
    waitingLists: [...waitingLists.filter((other) => other !== before), before?.isNew && !isRemoved ? { ...change, isNew: true } : change],
    // Its wares would only be refused.
    ...(isRemoved && { waitingOwn: waitingOwn.filter(({ item }) => item?.listId !== change.id) }),
  });
}

/** The database has answered. The same list can have been changed again while we waited. */
export function settleList(change: ListChange, isSaved: boolean) {
  const { ownLists = [], waitingLists = [] } = phoneList();
  save({ waitingLists: waitingLists.filter((other) => JSON.stringify(other) !== JSON.stringify(change)), ...(isSaved && { ownLists: withListChanges(ownLists, [change]) }) });
}

export function hasWaiting(): boolean {
  const { waiting, waitingOwn = [], waitingLists = [], waitingCodes = [] } = phoneList();
  return [waiting, waitingOwn, waitingLists, waitingCodes].some(({ length }) => length > 0);
}
