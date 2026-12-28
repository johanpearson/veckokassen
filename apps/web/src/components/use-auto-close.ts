import { type RefObject, useEffect, useEffectEvent } from "react";
import type { LatestChange } from "../design/latest-change";

const milliseconds = 8000;

interface AutoCloseOptions {
  toast: RefObject<HTMLElement | null>;
  /** Starts again with each change. */
  latest: LatestChange | undefined;
  onClose: () => void;
}

export function useAutoClose({ toast, latest, onClose }: AutoCloseOptions) {
  const closeUnlessUsed = useEffectEvent(() => {
    // Not while somebody is about to press one of its buttons.
    if (!toast.current?.matches(":has(:focus)")) onClose();
  });
  useEffect(() => {
    if (!latest) return;
    const timer = setInterval(closeUnlessUsed, milliseconds);
    return () => clearInterval(timer);
  }, [latest]);
}
