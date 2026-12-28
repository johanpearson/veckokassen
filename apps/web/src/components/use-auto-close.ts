import { type RefObject, useEffect } from "react";
import type { LatestChange } from "../design/Latest";

const milliseconds = 8000;

interface AutoCloseOptions {
  toast: RefObject<HTMLElement | null>;
  /** Starts again with each change. */
  latest: LatestChange | undefined;
  onClose: () => void;
}

export function useAutoClose({ toast, latest, onClose }: AutoCloseOptions) {
  useEffect(() => {
    if (!latest) return;
    const timer = setInterval(() => {
      // Not while somebody is about to press one of its buttons.
      if (!toast.current?.matches(":has(:focus)")) onClose();
    }, milliseconds);
    return () => clearInterval(timer);
  }, [toast, latest, onClose]);
}
