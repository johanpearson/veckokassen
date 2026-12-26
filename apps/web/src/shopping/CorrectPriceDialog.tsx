import { type SyntheticEvent, useEffect, useId, useRef, useState } from "react";
import { correctPriceTexts } from "./correct-price.texts";
import { CorrectPriceFields, type CorrectPriceFieldsProps, type PaidInStore } from "./CorrectPriceFields";
import { correctPrice } from "./sync-list";

interface CorrectPriceDialogProps extends Pick<CorrectPriceFieldsProps, "item" | "stores"> {
  onSaved: (saved: PaidInStore) => void;
  onClose: () => void;
}

export function CorrectPriceDialog({ item, stores, onSaved, onClose }: CorrectPriceDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [isBusy, setIsBusy] = useState(false);
  useEffect(() => dialog.current?.showModal(), []);
  /** What has started cannot be cancelled. */
  const cancel = (event: SyntheticEvent) => {
    if (isBusy) event.preventDefault();
    else dialog.current?.close();
  };
  const save = async (paid: PaidInStore) => {
    setIsBusy(true);
    const isSaved = await correctPrice(paid);
    setIsBusy(false);
    if (isSaved) {
      // First, since a screen reader does not hear what is behind the dialog.
      dialog.current?.close();
      onSaved(paid);
    }
    return isSaved;
  };
  return (
    <dialog ref={dialog} aria-labelledby={id} onCancel={cancel} onClose={onClose}>
      <h2 id={id}>{correctPriceTexts.title(item)}</h2>
      <CorrectPriceFields item={item} stores={stores} isBusy={isBusy} onSave={save} />
      <output>{isBusy && correctPriceTexts.saving}</output>
      <button type="button" className="text-button" onClick={cancel}>
        {correctPriceTexts.cancel}
      </button>
    </dialog>
  );
}
