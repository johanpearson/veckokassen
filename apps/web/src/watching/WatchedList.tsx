import { useRef, useState } from "react";
import { Surface } from "../components/Surface";
import type { LatestChange } from "../design/latest-change";
import { putOnMat } from "../shopping/put-on-mat";
import { shoppingTexts } from "../shopping/shopping.texts";
import type { ShownWare } from "./shown-wares";
import { useOnList } from "./use-on-list";
import type { Watching } from "./use-watched";
import { watchedTexts } from "./watched.texts";
import type { WatchedWare } from "./watched-wares";
import { WatchedRow } from "./WatchedRow";
import { WatchedSheet } from "./WatchedSheet";

interface WatchedListProps {
  wares: readonly ShownWare[];
  watching: Watching;
  onLatest: (latest: LatestChange | undefined) => void;
}

export function WatchedList({ wares, watching, onLatest }: WatchedListProps) {
  const [opened, setOpened] = useState<string>();
  const onList = useOnList();
  const list = useRef<HTMLUListElement>(null);
  const open = wares.find(({ ware }) => ware === opened);

  const put = async (ware: WatchedWare) => {
    onLatest({ text: shoppingTexts.added(watchedTexts.wareName(ware)) });
    if (!(await putOnMat(ware.ware))) onLatest({ text: shoppingTexts.refused });
  };
  const undo = async (ware: WatchedWare) => {
    list.current?.focus({ preventScroll: true });
    const saved = await watching.watch(ware);
    onLatest(saved === "saved" ? undefined : { text: watchedTexts.problems[saved] });
  };
  const stop = async (ware: WatchedWare) => {
    // The row disappears.
    list.current?.focus({ preventScroll: true });
    const saved = await watching.stop(ware);
    onLatest(saved === "saved" ? { text: watchedTexts.stopped(ware), undo: () => void undo(ware) } : { text: watchedTexts.problems.failed });
  };
  return (
    <>
      <Surface look="milk" className="rows-card">
        <ul ref={list} className="rows watched" tabIndex={-1} aria-label={watchedTexts.list}>
          {wares.map((ware) => (
            <WatchedRow key={ware.ware} ware={ware} hasStores={watching.hasStores} {...onList(ware.ware)} onPut={() => void put(ware)} onChange={() => setOpened(ware.ware)} />
          ))}
        </ul>
      </Surface>
      {open && <WatchedSheet key={open.ware} ware={open} choose={watching.choose} link={watching.link} onStop={() => void stop(open)} onClose={() => setOpened(undefined)} />}
    </>
  );
}
