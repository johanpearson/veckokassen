import { useLayoutEffect } from "react";

/** For a screen that takes the place of another one without a new address. */
export function useStartAtTop() {
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    // The pressed button is gone, so a screen reader starts from the top of the new screen.
    document.getElementById("root")?.focus({ preventScroll: true });
  }, []);
}
