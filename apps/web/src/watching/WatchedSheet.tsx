import { useEffect, useRef } from "react";
import { Sheet } from "../components/Sheet";
import { WareInStores } from "../stores/WareInStores";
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
  useEffect(() => sheet.current?.showModal(), []);
  const stop = () => {
    sheet.current?.close();
    onStop();
  };
  return (
    <Sheet ref={sheet} title={watchedTexts.wareName(ware)} onClose={onClose}>
      <BrandChoice ware={ware} onChoose={choose} />
      {ware.links.length > 0 && <WareInStores ware={ware} onSave={link} />}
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
