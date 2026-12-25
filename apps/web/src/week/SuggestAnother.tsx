import { useRef } from "react";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { weekTexts } from "./week.texts";

interface SuggestAnotherProps {
  /** Nothing in the week is lost. */
  isEmpty: boolean;
  isReady: boolean;
  onSuggest: () => void;
}

export function SuggestAnother({ isEmpty, isReady, onSuggest }: SuggestAnotherProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const confirm = () => {
    dialog.current?.close();
    onSuggest();
  };
  return (
    <>
      <button type="button" className="text-button" disabled={!isReady} onClick={() => (isEmpty ? onSuggest() : dialog.current?.showModal())}>
        {weekTexts.suggestAnother}
      </button>
      <ConfirmDialog ref={dialog} texts={weekTexts.another} onConfirm={confirm} />
    </>
  );
}
