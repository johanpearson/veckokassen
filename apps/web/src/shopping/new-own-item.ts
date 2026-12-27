import type { OwnChange, OwnItem } from "./own-item";

/** Something that is not on the list yet. The id is made here, so that it is the same item however many times it is sent. undefined is Mat. */
export function newOwnItem(text: string, listId?: string) {
  const item: OwnItem = { id: crypto.randomUUID(), listId: listId ?? null, text, place: null, markedOn: null };
  return { id: item.id, item, isNew: true } satisfies OwnChange;
}
