import { type RefObject, useRef } from "react";
import type { LatestChange } from "../design/latest-change";
import "./Surface.css";
import "./Toast.css";
import { ToastButtons } from "./ToastButtons";
import { useAutoClose } from "./use-auto-close";

interface ToastProps {
  latest: LatestChange | undefined;
  /** Also when it has been there for a while. */
  onClose: () => void;
  isBusy?: boolean;
  /** Can get the focus from a pressed button that disappears. */
  ref?: RefObject<HTMLDivElement | null>;
}

/** Says above the dock what has just been changed, with a way back. */
export function Toast({ latest, onClose, isBusy = false, ref }: ToastProps) {
  const own = useRef<HTMLDivElement>(null);
  const toast = ref ?? own;
  /** The pressed button is about to disappear, and the focus with it. */
  const press = (work: () => void) => {
    toast.current?.focus({ preventScroll: true });
    work();
  };
  useAutoClose({ toast, latest: isBusy || latest?.stays ? undefined : latest, onClose });
  return (
    <div ref={toast} className={latest ? "toast surface-glass" : "toast"} tabIndex={-1}>
      {/* Always there, or a screen reader does not say what is put in it. */}
      <output>{latest?.text}</output>
      {latest && <ToastButtons latest={latest} isBusy={isBusy} onPress={press} onClose={onClose} />}
    </div>
  );
}
