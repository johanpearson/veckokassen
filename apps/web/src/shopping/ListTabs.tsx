import { type RefCallback, useEffect, useRef, useState } from "react";
import { NameSheet } from "../design/NameSheet";
import { icons } from "../home/icons";
import { listsTexts } from "./lists.texts";
import type { OwnList } from "./own-list";

interface ListTabsProps {
  lists: readonly OwnList[];
  /** undefined is Mat. */
  shown: OwnList | undefined;
  tabRef: (id: string | undefined) => RefCallback<HTMLElement>;
  onShow: (id: string | undefined) => void;
  onMake: (name: string) => void;
}

export function ListTabs({ lists, shown, tabRef, onShow, onMake }: ListTabsProps) {
  const [isMaking, setIsMaking] = useState(false);
  const tabs = useRef<HTMLElement>(null);
  // With many lists it can be outside the row.
  useEffect(() => {
    // Returns a promise in new browsers, which is no way to end an effect.
    void tabs.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [shown?.id, shown?.name]);
  return (
    <>
      <div className="tabs list-tabs">
        <nav ref={tabs} aria-label={listsTexts.lists}>
          {[{ id: undefined, name: listsTexts.mat }, ...lists].map(({ id, name }) => (
            <button key={id ?? "mat"} ref={tabRef(id)} type="button" aria-pressed={id === shown?.id} onClick={() => onShow(id)}>
              {name}
            </button>
          ))}
        </nav>
        <button type="button" aria-label={listsTexts.newList} aria-haspopup="dialog" onClick={() => setIsMaking(true)}>
          <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
            <path d={icons.plus} />
          </svg>
        </button>
      </div>
      {isMaking && <NameSheet texts={listsTexts} title={listsTexts.newList} action={listsTexts.make} onSave={onMake} onClose={() => setIsMaking(false)} />}
    </>
  );
}
