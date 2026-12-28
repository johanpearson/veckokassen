import { type RefObject, useId } from "react";
import { Sheet } from "../components/Sheet";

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

export function ConfirmDialog({ ref, texts, status, isBusy = false, onConfirm, onClose }: ConfirmDialogProps) {
  const id = useId();
  const cancel = () => {
    if (!isBusy) ref.current?.close();
  };
  return (
    <Sheet ref={ref} title={texts.question} describedBy={id} isBusy={isBusy} onClose={onClose}>
      <p id={id}>{texts.explanation}</p>
      <output>{status}</output>
      <button type="button" className="text-button" onClick={cancel}>
        {texts.cancel}
      </button>
      <button type="button" className="main-button" onClick={onConfirm}>
        {texts.confirm}
      </button>
    </Sheet>
  );
}
