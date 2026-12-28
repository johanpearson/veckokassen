import { X } from "lucide-react";
import { useRef } from "react";
import type { LatestChange } from "../design/Latest";
import { latestTexts } from "../design/latest.texts";
import "./Surface.css";
import "./Toast.css";
import { toastTexts } from "./toast.texts";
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
  useAutoClose({ toast, latest: isBusy ? undefined : latest, onClose });
  return (
    <div ref={toast} className={latest ? "toast surface-glass" : "toast"}>
      {/* Always there, or a screen reader does not say what is put in it. */}
      <output>{latest?.text}</output>
      {latest?.undo && (
        <button type="button" disabled={isBusy} onClick={latest.undo}>
          {latest.undoText ?? latestTexts.undo}
        </button>
      )}
      {latest && (
        <button type="button" aria-label={toastTexts.close} onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
