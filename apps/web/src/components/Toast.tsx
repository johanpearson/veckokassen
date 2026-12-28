import { useRef } from "react";
import type { LatestChange } from "../design/Latest";
import "./Surface.css";
import "./Toast.css";
import { ToastButtons } from "./ToastButtons";
import { useAutoClose } from "./use-auto-close";

interface ToastProps {
  latest: LatestChange | undefined;
  /** Also when it has been there for a while. */
  onClose: () => void;
  isBusy?: boolean;
}

/** Says above the dock what has just been changed, with a way back. */
export function Toast({ latest, onClose, isBusy = false }: ToastProps) {
  const toast = useRef<HTMLDivElement>(null);
  /** The pressed button is about to disappear, and the focus with it. */
  const press = (work: () => void) => {
    toast.current?.focus();
    work();
  };
  useAutoClose({ toast, latest: isBusy ? undefined : latest, onClose });
  return (
    <div ref={toast} className={latest ? "toast surface-glass" : "toast"} tabIndex={-1}>
      {/* Always there, or a screen reader does not say what is put in it. */}
      <output>{latest?.text}</output>
      {latest && <ToastButtons latest={latest} isBusy={isBusy} onPress={press} onClose={onClose} />}
    </div>
  );
}
