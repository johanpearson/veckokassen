import { useRef } from "react";

/** With a finger the list stays where it is. With a keyboard you have to see where you are. */
function focusRow(element: HTMLElement) {
  // What is folded cannot have the focus, but what opens it can.
  const target = element.closest("details:not([open])")?.querySelector("summary") ?? element;
  target.focus({ preventScroll: true });
  if (target.matches(":focus-visible")) (target.closest("li") ?? target).scrollIntoView({ block: "nearest" });
}

/** What was pressed can disappear or move, so the focus goes to what has the key once it is shown. */
export function useFocus() {
  const wanted = useRef<string>(undefined);
  const shown = useRef(new Map<string, HTMLElement | null>());
  const refFor = (key: string) => (element: HTMLElement | null) => {
    shown.current.set(key, element);
    if (!element || wanted.current !== key) return;
    wanted.current = undefined;
    focusRow(element);
  };
  return { refFor, focusOn: (key: string) => void (wanted.current = key), hasFocus: (key: string) => shown.current.get(key) === document.activeElement };
}
