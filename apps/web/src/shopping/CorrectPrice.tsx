import type { ShoppingItem } from "@veckokassen/domain";
import { useState } from "react";
import { correctableWares } from "./correctable-wares";
import { correctPriceTexts } from "./correct-price.texts";
import { CorrectPriceDialog } from "./CorrectPriceDialog";
import type { CorrectPriceFieldsProps } from "./CorrectPriceFields";
import type { FetchedList } from "./phone-list";
import type { StoreChoice } from "./store-choice";

interface CorrectPriceProps {
  items: readonly ShoppingItem[];
  /** The one that the list is for. When none is suggested, the person chooses among all. */
  choice: StoreChoice | undefined;
  list: FetchedList | undefined;
}

export function CorrectPrice({ items, choice, list }: CorrectPriceProps) {
  const stores = choice ? [choice.store] : (list?.stores ?? []);
  /** As the list was when it was opened, so that the person never writes a price for another store if the list changes meanwhile. */
  const [opened, setOpened] = useState<Pick<CorrectPriceFieldsProps, "items" | "stores">>();
  const [saved, setSaved] = useState<string>();
  const open = () => {
    setSaved(undefined);
    setOpened({ items, stores });
  };
  if (stores.length === 0) return null;
  return (
    <div className="correct-price">
      <output>{saved}</output>
      {stores.some((store) => correctableWares(items, store).length > 0) && (
        <button type="button" className="mark" onClick={open}>
          {correctPriceTexts.title}
        </button>
      )}
      {opened && <CorrectPriceDialog {...opened} onSaved={(paid) => setSaved(correctPriceTexts.saved(paid))} onClose={() => setOpened(undefined)} />}
    </div>
  );
}
