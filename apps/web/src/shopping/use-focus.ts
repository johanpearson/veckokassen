import { useRef } from "react";

/** With a finger the list stays where it is. With a keyboard you have to see where you are. */
function focusRow(element: HTMLElement) {
  element.focus({ preventScroll: true });
  if (element.matches(":focus-visible")) element.closest("li")?.scrollIntoView({ block: "nearest" });
}

/** What was pressed can disappear or move, so the focus goes to what has the key once it is shown. */
export function useFocus() {
  const wanted = useRef<string>(undefined);
  const refFor = (key: string) => (element: HTMLElement | null) => {
    if (!element || wanted.current !== key) return;
    wanted.current = undefined;
    focusRow(element);
  };
  return { refFor, focusOn: (key: string) => void (wanted.current = key) };
}
