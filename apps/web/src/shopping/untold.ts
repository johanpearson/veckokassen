import type { OwnChange, OwnItem } from "./own-item";

/** A ware that the person has put on a list or taken off it on this phone, and has not told the others about. */
export interface Untold extends Pick<OwnItem, "id" | "listId" | "text"> {
  /** false: it was on the list before. */
  readonly isNew: boolean;
}

interface Known {
  /** Before the change. */
  readonly own: readonly OwnItem[];
  readonly untold: readonly Untold[];
}

// shortcut: somebody who never tells anyone keeps the latest 100, raise it if anyone tells about more at once.
const most = 100;

const hasId = (id: string) => (other: { readonly id: string }) => other.id === id;

/** Remembers the first change of a ware. What it has led to is decided in untoldOn, so an undo needs nothing here. */
export function withUntold({ own, untold }: Known, { id, item }: OwnChange): readonly Untold[] {
  const known = untold.find(hasId(id));
  // Taken off and put back. When it has been bought it leaves the list by itself, and that is not a removal.
  if (known) return item && !known.isNew ? untold.filter((other) => other !== known) : untold;
  const remember = ({ listId = null, text }: OwnItem, isNew: boolean) => [...untold, { id, listId, text, isNew }].slice(-most);
  const before = own.find(hasId(id));
  if (!before) return item ? remember(item, true) : untold;
  return item ? untold : remember(before, false);
}

/** Only what the others would notice: new and left to buy, or no longer on the list. own is the list now. */
export function untoldOn({ own, untold }: Known, listId: string | undefined) {
  const onList = untold.filter(({ listId: id }) => (id ?? undefined) === listId);
  const toBuy = own.filter(({ place }) => !place);
  return {
    added: onList.filter(({ id, isNew }) => isNew && toBuy.some(hasId(id))),
    removed: onList.filter(({ id, isNew }) => !isNew && !own.some(hasId(id))),
  };
}
