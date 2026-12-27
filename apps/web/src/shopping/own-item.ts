import type { BoughtItem } from "./bought-item";

/** What someone in the household has written. It belongs to no week. */
export interface OwnItem {
  readonly id: string;
  /** null is Mat. Phones can have items from before there were other lists. */
  readonly listId?: string | null;
  readonly text: string;
  /** null while it is left to buy. */
  readonly place: "basket" | "home" | null;
  /** The day that it got its place, as "2026-12-28". */
  readonly markedOn: string | null;
}

export interface OwnChange {
  readonly id: string;
  /** undefined takes it off the list. */
  readonly item?: OwnItem | undefined;
  /** Written just now. If it is there already it has been sent before, and someone can have bought it since. */
  readonly isNew?: boolean;
  /** For the history, when it is in the basket. */
  readonly purchase?: BoughtItem | undefined;
}

/** The phone's own day. */
export const dayOf = (date: Date) => date.toLocaleDateString("sv-SE");

/** What was bought is gone the next day. Decided when the list is shown, since the phone can have been without a network since yesterday. */
export const shownOwn = (items: readonly OwnItem[], today: Date) => items.filter(({ markedOn }) => !markedOn || markedOn >= dayOf(today));
