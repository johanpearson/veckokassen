import { useState } from "react";
import { keyOf } from "./store";
import { tabOf } from "./tab-of";
import type { Link, WareLinks } from "./ware-links";
import { WareForm } from "./WareForm";
import { waresTexts } from "./wares.texts";

interface WareRowProps {
  ware: WareLinks;
  /** false when it was not saved. */
  onSave: (links: readonly Link[]) => Promise<boolean>;
}

/** What a ware is called in each store. One press approves all the suggestions. */
export function WareRow({ ware, onSave }: WareRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<"busy" | "notSaved">();
  const { ware: name, links } = ware;
  const save = async (reviewed: readonly Link[]) => {
    if (status === "busy") return;
    setStatus("busy");
    const isSaved = await onSave(reviewed);
    setStatus(isSaved ? undefined : "notSaved");
    if (isSaved) setIsOpen(false);
  };
  return (
    <li className="ware">
      <h2>{name}</h2>
      {isOpen ? (
        <WareForm ware={ware} isBusy={status === "busy"} onSave={save} onCancel={() => setIsOpen(false)} />
      ) : (
        <>
          <dl>
            {links.map((link) => (
              <div key={keyOf(link.store)}>
                <dt>{link.store.name}</dt>
                <dd>{waresTexts.product(link)}</dd>
              </div>
            ))}
          </dl>
          <div className="ware-buttons">
            <button type="button" className="text-button" aria-label={waresTexts.changeFor(ware)} onClick={() => setIsOpen(true)}>
              {waresTexts.change}
            </button>
            {tabOf(links) === "review" && (
              <button type="button" className="mark" aria-label={waresTexts.rightFor(ware)} onClick={() => save(links)}>
                {waresTexts.right}
              </button>
            )}
          </div>
        </>
      )}
      {status === "notSaved" && <p role="alert">{waresTexts.notSaved}</p>}
    </li>
  );
}
