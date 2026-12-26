import { useRef, useState } from "react";
import { keyOf } from "./store";
import { storeName } from "./store-name";
import { tabOf } from "./tab-of";
import { toSave } from "./to-save";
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
  const heading = useRef<HTMLHeadingElement>(null);
  const open = (isNowOpen: boolean) => {
    setIsOpen(isNowOpen);
    // The pressed button disappears.
    heading.current?.focus({ preventScroll: true });
  };
  const save = async (reviewed: readonly Link[]) => {
    if (status === "busy") return;
    setStatus("busy");
    const isSaved = await onSave(toSave(links, reviewed));
    setStatus(isSaved ? undefined : "notSaved");
    if (isSaved) setIsOpen(false);
  };
  return (
    <li className="ware">
      <h2 ref={heading} tabIndex={-1}>{name}</h2>
      {isOpen ? (
        <WareForm ware={ware} isBusy={status === "busy"} onSave={save} onCancel={() => open(false)} />
      ) : (
        <>
          <dl>
            {links.map((link) => (
              <div key={keyOf(link.store)}>
                <dt>{storeName(link.store)}</dt>
                <dd>{waresTexts.product(link)}</dd>
              </div>
            ))}
          </dl>
          <div className="ware-buttons">
            <button type="button" className="text-button" aria-label={waresTexts.changeFor(ware)} onClick={() => open(true)}>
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
