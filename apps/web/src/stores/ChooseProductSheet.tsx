import { useEffect, useRef } from "react";
import { Sheet } from "../components/Sheet";
import { Attribution } from "./Attribution";
import { useWares } from "./use-wares";
import { WareInStores } from "./WareInStores";
import { waresTexts } from "./wares.texts";

interface ChooseProductSheetProps {
  /** Its name in our list. */
  ware: string;
  onClose: () => void;
}

/** Which product the price comes from in each store, for one ware. */
export function ChooseProductSheet({ ware: name, onClose }: ChooseProductSheetProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const { stores, wares, isUnreachable, save } = useWares();
  useEffect(() => sheet.current?.showModal(), []);
  const ware = wares.find((each) => each.ware === name);
  return (
    <Sheet ref={sheet} title={waresTexts.chooseFor(name)} onClose={onClose}>
      {isUnreachable && <p role="alert">{waresTexts.unreachable}</p>}
      {!stores && !isUnreachable && <p>{waresTexts.loading}</p>}
      {stores && !ware && <p>{waresTexts.notSearched}</p>}
      {ware && (
        <>
          <WareInStores ware={ware} onSave={save} />
          <p className="support">{waresTexts.aboutPrice}</p>
          <Attribution />
        </>
      )}
    </Sheet>
  );
}
