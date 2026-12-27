/** A list besides Mat, which always exists and is not one of these. It only has what the household has written. */
export interface OwnList {
  readonly id: string;
  readonly name: string;
}

export interface ListChange {
  readonly id: string;
  /** undefined removes the list and everything on it. */
  readonly name?: string;
  /** Made on this phone. Without it the list is only given a new name, so that one that someone else has removed does not come back. */
  readonly isNew?: boolean;
}

function withListChange(lists: readonly OwnList[], { id, name, isNew = false }: ListChange): readonly OwnList[] {
  if (name === undefined || isNew) return [...lists.filter((list) => list.id !== id), ...(name === undefined ? [] : [{ id, name }])];
  return lists.map((list) => (list.id === id ? { id, name } : list));
}
export const withListChanges = (lists: readonly OwnList[], changes: readonly ListChange[]) => changes.reduce(withListChange, lists);

interface ListsOnPhone {
  readonly ownLists?: readonly OwnList[];
  readonly waitingLists?: readonly ListChange[];
}
/** With the changes that wait to be sent, in the same order on every phone. */
export const listsNow = ({ ownLists = [], waitingLists = [] }: ListsOnPhone) => withListChanges(ownLists, waitingLists).toSorted((a, b) => a.name.localeCompare(b.name, "sv"));
