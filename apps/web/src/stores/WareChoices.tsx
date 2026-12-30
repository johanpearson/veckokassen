import { useState } from "react";
import { LinkList } from "./LinkList";
import { stateOf } from "./state-of";
import { toSave } from "./to-save";
import type { Link, WareLinks } from "./ware-links";
import { WareForm } from "./WareForm";
import { waresTexts } from "./wares.texts";

interface WareChoicesProps {
  ware: WareLinks;
  /** false when it was not saved. */
  onSave: (links: readonly Link[]) => Promise<boolean>;
  /** The pressed button disappears, so the focus must go somewhere else. */
  onToggle: () => void;
}

/** What a ware is in each store. One press approves all the suggestions. */
export function WareChoices({ ware, onSave, onToggle }: WareChoicesProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<"busy" | "notSaved">();
  const { links } = ware;
  const open = (isNowOpen: boolean) => {
    setIsOpen(isNowOpen);
    onToggle();
  };
  const save = async (reviewed: readonly Link[]) => {
    if (status === "busy") return;
    setStatus("busy");
    const isSaved = await onSave(toSave(links, reviewed));
    setStatus(isSaved ? undefined : "notSaved");
    if (isSaved) setIsOpen(false);
  };
  return (
    <>
      {isOpen ? (
        <WareForm ware={ware} isBusy={status === "busy"} onSave={save} onCancel={() => open(false)} />
      ) : (
        <>
          <LinkList links={links} />
          <div className="ware-buttons">
            <button type="button" className="text-button" aria-label={waresTexts.changeFor(ware)} onClick={() => open(true)}>
              {waresTexts.change}
            </button>
            {stateOf(links) === "suggested" && (
              <button type="button" className="mark" aria-label={waresTexts.rightFor(ware)} onClick={() => save(links)}>
                {waresTexts.right}
              </button>
            )}
          </div>
        </>
      )}
      {status === "notSaved" && <p role="alert">{waresTexts.notSaved}</p>}
    </>
  );
}
