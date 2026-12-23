import { type RefObject, type SyntheticEvent, useId } from "react";

interface ConfirmDialogProps {
  /** Open it with showModal. */
  ref: RefObject<HTMLDialogElement | null>;
  texts: { readonly question: string; readonly explanation: string; readonly confirm: string; readonly cancel: string };
  status?: string | undefined;
  /** What has started cannot be cancelled. */
  isBusy?: boolean;
  onConfirm: () => void;
  onClose?: () => void;
}

export function ConfirmDialog({ ref, texts, status, isBusy, onConfirm, onClose }: ConfirmDialogProps) {
  const id = useId();
  const cancel = (event: SyntheticEvent) => {
    if (isBusy) event.preventDefault();
    else ref.current?.close();
  };
  return (
    <dialog ref={ref} aria-labelledby={`${id}-question`} aria-describedby={`${id}-explanation`} onCancel={cancel} onClose={onClose}>
      <h2 id={`${id}-question`}>{texts.question}</h2>
      <p id={`${id}-explanation`}>{texts.explanation}</p>
      <output>{status}</output>
      <button type="button" className="text-button" onClick={cancel}>
        {texts.cancel}
      </button>
      <button type="button" className="main-button" onClick={onConfirm}>
        {texts.confirm}
      </button>
    </dialog>
  );
}
