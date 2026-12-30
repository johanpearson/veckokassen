import { useRef } from "react";
import type { Link, WareLinks } from "./ware-links";
import { WareChoices } from "./WareChoices";
import { waresTexts } from "./wares.texts";

interface WareInStoresProps {
  ware: WareLinks;
  /** false when it was not saved. */
  onSave: (reviewed: WareLinks) => Promise<boolean>;
}

/** In a sheet: what a ware is in each store, and the way to choose something else. */
export function WareInStores({ ware, onSave }: WareInStoresProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  // The pressed button disappears.
  const focusHeading = () => heading.current?.focus({ preventScroll: true });
  const save = async (links: readonly Link[]) => {
    const isSaved = await onSave({ ware: ware.ware, links });
    if (isSaved) focusHeading();
    return isSaved;
  };
  return (
    <div className="ware">
      <h3 ref={heading} tabIndex={-1}>
        {waresTexts.inStores}
      </h3>
      <WareChoices ware={ware} onSave={save} onToggle={focusHeading} />
    </div>
  );
}
