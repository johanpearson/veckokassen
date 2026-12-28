import { type RefObject, type SyntheticEvent, useCallback, useEffect } from "react";

/** The ways to close a sheet: the button, Escape and a press outside. None of them does anything while it is busy, since what has started cannot be cancelled. */
export function useClosing(ref: RefObject<HTMLDialogElement | null>, isBusy: boolean) {
  const close = useCallback(() => {
    if (!isBusy) ref.current?.close();
  }, [ref, isBusy]);
  useEffect(() => {
    const sheet = ref.current;
    /** The sheet itself is only pressed outside its content. */
    const closeOutside = ({ target }: MouseEvent) => {
      if (target === sheet) close();
    };
    sheet?.addEventListener("click", closeOutside);
    return () => sheet?.removeEventListener("click", closeOutside);
  }, [ref, close]);
  /** For Escape. */
  const cancel = (event: SyntheticEvent) => {
    if (isBusy) event.preventDefault();
  };
  return { close, cancel };
}
