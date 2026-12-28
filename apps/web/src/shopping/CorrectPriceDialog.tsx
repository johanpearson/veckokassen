import { useEffect, useRef, useState } from "react";
import { Sheet } from "../components/Sheet";
import { correctPriceTexts } from "./correct-price.texts";
import { CorrectPriceFields, type CorrectPriceFieldsProps, type PaidInStore } from "./CorrectPriceFields";
import { correctPrice } from "./sync-list";

interface CorrectPriceDialogProps extends Pick<CorrectPriceFieldsProps, "item" | "sources"> {
  onSaved: (saved: PaidInStore) => void;
  onClose: () => void;
}

export function CorrectPriceDialog({ item, sources, onSaved, onClose }: CorrectPriceDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  useEffect(() => dialog.current?.showModal(), []);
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
    <Sheet ref={dialog} title={correctPriceTexts.title(item)} isBusy={isBusy} onClose={onClose}>
      <CorrectPriceFields item={item} sources={sources} isBusy={isBusy} onSave={save} />
      <output>{isBusy && correctPriceTexts.saving}</output>
    </Sheet>
  );
}
