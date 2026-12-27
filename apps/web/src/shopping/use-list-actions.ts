import type { LatestOnList } from "./latest-on-list";
import { listsTexts } from "./lists.texts";
import type { ListChange, OwnList } from "./own-list";
import { showList } from "./phone-list";
import { useFocus } from "./use-focus";

interface ListActions {
  readonly change: (change: ListChange) => void;
  readonly onLatest: (latest: LatestOnList | undefined) => void;
}

const tabOf = (id: string | undefined) => `list ${id}`;

/** What was pressed disappears with its sheet or its list, so the focus goes to the tab of the list that is shown instead. */
export function useListActions({ change, onLatest }: ListActions) {
  const { refFor, focusOn } = useFocus();
  const show = (id: string | undefined) => {
    onLatest(undefined);
    showList(id);
  };
  const showNew = (list: OwnList) => {
    focusOn(tabOf(list.id));
    change({ ...list, isNew: true });
    show(list.id);
  };
  return {
    tabRef: (id: string | undefined) => refFor(tabOf(id)),
    show,
    // The id is made here, so that it is the same list however many times it is sent.
    make: (name: string) => showNew({ id: crypto.randomUUID(), name }),
    /** With wares the person has been asked first. */
    remove: (list: OwnList, isEmpty: boolean) => {
      focusOn(tabOf(undefined));
      change({ id: list.id });
      show(undefined);
      onLatest({ text: listsTexts.isRemoved(list), ...(isEmpty && { undo: () => showNew(list) }) });
    },
  };
}
