import { useEffect, useRef, useState } from "react";
import { type Checked, loadChecked, saveCheck } from "./checked-items";
import type { shoppingTexts } from "./shopping.texts";

type CheckedState =
  /** Not loaded yet. */
  | { readonly checked?: undefined; readonly problem?: "unreachable" }
  | { readonly checked: Checked; readonly problem?: keyof typeof shoppingTexts.problems };

function withCheck(checked: Checked | undefined, item: string, quantity: string | undefined): Checked {
  const others = [...(checked ?? [])].filter(([other]) => other !== item);
  return new Map(quantity === undefined ? others : [...others, [item, quantity]]);
}

/** What the household has put in the basket. Loaded each time the list is opened. */
export function useChecked(week: string) {
  const [state, setState] = useState<CheckedState>({});
  const saving = useRef(new Set<string>());

  useEffect(() => {
    void loadChecked(week).then((loaded) => setState(loaded === "unreachable" ? { problem: loaded } : { checked: loaded }));
  }, [week]);

  /** Shows the change at once, and takes it back if it was not saved. */
  const change = async (item: string, quantity: string | undefined) => {
    if (saving.current.has(item)) return;
    saving.current.add(item);
    const before = state.checked?.get(item);
    setState(({ checked }) => ({ checked: withCheck(checked, item, quantity) }));
    // shortcut: a second press waits for the first, and a change whose answer was lost shows first the next time. The queue in #47 replaces this.
    const isSaved = await saveCheck({ week, item, quantity });
    saving.current.delete(item);
    if (!isSaved) setState(({ checked }) => ({ checked: withCheck(checked, item, before), problem: "failed" }));
  };

  return { ...state, change };
}
