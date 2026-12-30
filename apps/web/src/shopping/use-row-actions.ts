import { atHomeTexts } from "./at-home.texts";
import type { LatestOnList } from "./latest-on-list";
import type { NewPlace } from "./list-changes";
import type { ListRow } from "./list-rows";
import { nextToBuy } from "./next-to-buy";
import { shoppingTexts } from "./shopping.texts";
import { useFocus } from "./use-focus";
import { useSettling } from "./use-settling";

interface RowActionOptions {
  readonly toBuy: readonly ListRow[];
  readonly move: (row: ListRow, place: NewPlace) => void;
  readonly onLatest: (latest: LatestOnList | undefined) => void;
}

const boxOf = (key: string) => `box ${key}`;

/** What a press or a swipe does with a row, how it is undone, and where the focus goes when the row moves. */
export function useRowActions({ toBuy, move, onLatest }: RowActionOptions) {
  const { refFor, focusOn, hasFocus } = useFocus();
  // The last one to buy takes the focus along to the basket.
  const { settling, settle } = useSettling((key) => hasFocus(boxOf(key)) && focusOn(boxOf(key)));

  const putBack = (row: ListRow, place: "basket" | "list") => {
    focusOn(row.key);
    onLatest(undefined);
    move(row, place);
  };
  const undoFor = (row: ListRow) => () => putBack(row, row.isChecked ? "basket" : "list");
  /** The focus goes with the first of them. */
  const haveAll = (rows: readonly ListRow[]) => {
    const [first] = rows;
    if (!first) return;
    focusOn(first.key);
    const undo = () => {
      focusOn(first.key);
      onLatest(undefined);
      for (const row of rows) move(row, "list");
    };
    onLatest({ text: atHomeTexts.areAtHome(rows), gone: rows.map(({ key }) => key), undo });
    for (const row of rows) move(row, "home");
  };
  const tick = (row: ListRow) => {
    focusOn(boxOf(nextToBuy(toBuy, row.key)));
    // The basket is folded, so a slip of the finger is undone here.
    onLatest({ text: shoppingTexts.isInBasket(row.item), gone: row.key, undo: undoFor(row) });
    settle(row.key);
    move(row, "basket");
  };
  const untick = (row: ListRow) => {
    focusOn(boxOf(row.key));
    onLatest(undefined);
    move(row, "list");
  };
  return {
    settling,
    boxRef: ({ key }: ListRow) => refFor(boxOf(key)),
    buttonRef: ({ key }: ListRow) => refFor(key),
    putBack: (row: ListRow) => putBack(row, "list"),
    check: (row: ListRow, isNowChecked: boolean) => (isNowChecked ? tick(row) : untick(row)),
    haveAll,
    focusOn: ({ key }: ListRow) => focusOn(key),
    haveIt: (row: ListRow) => {
      focusOn(row.key);
      onLatest({ text: shoppingTexts.isAtHome(row.item), gone: row.key, undo: undoFor(row) });
      move(row, "home");
    },
    remove: (row: ListRow) => {
      focusOn(nextToBuy(toBuy, row.key));
      onLatest({ text: shoppingTexts.isRemoved(row.item), gone: row.key, undo: undoFor(row) });
      move(row, "removed");
    },
  };
}
