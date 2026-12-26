import { useRef } from "react";

/** What was pressed can disappear or move, so the focus goes to what has the key once it is shown. */
export function useFocus() {
  const wanted = useRef<string>(undefined);
  const refFor = (key: string) => (element: HTMLElement | null) => {
    if (!element || wanted.current !== key) return;
    wanted.current = undefined;
    element.focus({ preventScroll: true });
  };
  return { refFor, focusOn: (key: string) => void (wanted.current = key) };
}
