import { useRef, useState } from "react";
import { Chip } from "../components/Chip";
import { ChipRow } from "../components/ChipRow";
import { Surface } from "../components/Surface";
import { type Tab, tabOf } from "./tab-of";
import type { WareLinks } from "./ware-links";
import { WareRow } from "./WareRow";
import { waresTexts } from "./wares.texts";

interface WareListProps {
  wares: readonly WareLinks[];
  /** false when it was not saved. */
  onSave: (reviewed: WareLinks) => Promise<boolean>;
}

export function WareList({ wares, onSave }: WareListProps) {
  const [tab, setTab] = useState<Tab>("review");
  const list = useRef<HTMLUListElement>(null);
  const inTab = (name: Tab) => wares.filter(({ links }) => tabOf(links) === name);
  const shown = inTab(tab);
  const save = async (reviewed: WareLinks) => {
    const isSaved = await onSave(reviewed);
    // The pressed button disappears.
    if (isSaved) list.current?.focus({ preventScroll: true });
    return isSaved;
  };
  return (
    <>
      <div className="small-chips">
        <ChipRow label={waresTexts.show}>
          {(["review", "unlinked", "done"] as const).map((name) => (
            <Chip key={name} isChosen={tab === name} onPress={() => setTab(name)}>
              {waresTexts.tabs[name]} {inTab(name).length}
            </Chip>
          ))}
        </ChipRow>
      </div>
      {shown.length === 0 && <p>{waresTexts.empty[tab]}</p>}
      <Surface look="milk" className="rows-card">
        <ul ref={list} className="rows wares" tabIndex={-1} aria-label={waresTexts.tabs[tab]}>
          {shown.map((ware) => (
            <WareRow key={ware.ware} ware={ware} onSave={(links) => save({ ...ware, links })} />
          ))}
        </ul>
      </Surface>
    </>
  );
}
