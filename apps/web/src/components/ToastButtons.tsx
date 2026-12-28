import { X } from "lucide-react";
import type { LatestChange } from "../design/latest-change";
import { latestTexts } from "../design/latest.texts";
import { toastTexts } from "./toast.texts";

interface ToastButtonsProps {
  latest: LatestChange;
  isBusy: boolean;
  /** Does what a button is for. */
  onPress: (work: () => void) => void;
  onClose: () => void;
}

export function ToastButtons({ latest: { undo, undoText = latestTexts.undo }, isBusy, onPress, onClose }: ToastButtonsProps) {
  return (
    <>
      {undo && (
        <button type="button" disabled={isBusy} onClick={() => onPress(undo)}>
          {undoText}
        </button>
      )}
      <button type="button" aria-label={toastTexts.close} onClick={() => onPress(onClose)}>
        <X size={20} aria-hidden="true" />
      </button>
    </>
  );
}
