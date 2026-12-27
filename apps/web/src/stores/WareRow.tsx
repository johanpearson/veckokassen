import { useRef } from "react";
import { WareChoices } from "./WareChoices";
import type { Link, WareLinks } from "./ware-links";

interface WareRowProps {
  ware: WareLinks;
  /** false when it was not saved. */
  onSave: (links: readonly Link[]) => Promise<boolean>;
}

/** A ware in all stores. */
export function WareRow({ ware, onSave }: WareRowProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <li className="ware">
      <h2 ref={heading} tabIndex={-1}>{ware.ware}</h2>
      <WareChoices ware={ware} onSave={onSave} onToggle={() => heading.current?.focus({ preventScroll: true })} />
    </li>
  );
}
