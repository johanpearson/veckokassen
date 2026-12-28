import { useEffect, useRef } from "react";
import { Sheet } from "../components/Sheet";
import type { Link, WareLinks } from "../stores/ware-links";
import { WareChoices } from "../stores/WareChoices";
import { BrandChoice } from "./BrandChoice";
import type { ShownWare } from "./shown-wares";
import type { Watching } from "./use-watched";
import { watchedTexts } from "./watched.texts";

interface WatchedSheetProps extends Pick<Watching, "choose" | "link"> {
  ware: ShownWare;
  onStop: () => void;
  onClose: () => void;
}

/** Which brands count, what the ware is in each store, and the way to stop. */
export function WatchedSheet({ ware, choose, link, onStop, onClose }: WatchedSheetProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => sheet.current?.showModal(), []);
  // The pressed button disappears.
  const focusHeading = () => heading.current?.focus({ preventScroll: true });
  const save = async (links: readonly Link[]) => {
    const reviewed: WareLinks = { ware: ware.ware, links };
    const isSaved = await link(reviewed);
    if (isSaved) focusHeading();
    return isSaved;
  };
  const stop = () => {
    sheet.current?.close();
    onStop();
  };
  return (
    <Sheet ref={sheet} title={watchedTexts.wareName(ware)} onClose={onClose}>
      <BrandChoice ware={ware} onChoose={choose} />
      {ware.links.length > 0 && (
        <div className="ware">
          <h3 ref={heading} tabIndex={-1}>
            {watchedTexts.inStores}
          </h3>
          <WareChoices ware={ware} onSave={save} onToggle={focusHeading} />
        </div>
      )}
      <ul>
        <li>
          <button type="button" onClick={stop}>
            {watchedTexts.stop}
          </button>
        </li>
      </ul>
    </Sheet>
  );
}
