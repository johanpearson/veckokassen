import type { OftenBought } from "@veckokassen/domain";
import type { RefObject } from "react";
import { Group } from "../design/Group";
import type { LatestChange } from "../design/latest-change";
import { SuggestedRow } from "./SuggestedRow";
import type { Watching } from "./use-watched";
import { watchedTexts } from "./watched.texts";
import type { Saved } from "./watched-wares";

interface SuggestedWaresProps {
  watching: Watching;
  /** Gets the focus, since the pressed row disappears. */
  latestRef: RefObject<HTMLDivElement | null>;
  onLatest: (latest: LatestChange | undefined) => void;
}

/** What the household buys often and can watch, or say no to. */
export function SuggestedWares({ watching, latestRef, onLatest }: SuggestedWaresProps) {
  if (watching.suggested.length === 0) return null;

  const answer = async (saving: Promise<Saved>, saved: LatestChange | undefined) => {
    latestRef.current?.focus({ preventScroll: true });
    const result = await saving;
    onLatest(result === "saved" ? saved : { text: watchedTexts.problems[result] });
    return result === "saved";
  };
  const watch = async ({ ware }: OftenBought) => {
    const watched = { ware, onlyBrand: null };
    const isSaved = await answer(watching.watch(watched), { text: watchedTexts.watched(watched) });
    if (isSaved && watching.hasStores) void watching.search();
  };
  const decline = (ware: OftenBought) => answer(watching.decline(ware), { text: watchedTexts.declined(ware), undo: () => void answer(watching.undoDecline(ware), undefined) });
  return (
    <Group title={watchedTexts.suggested} look="rows-card">
      <ul className="rows watched suggested-wares">
        {watching.suggested.map((ware) => (
          <SuggestedRow key={ware.ware} ware={ware} onWatch={() => void watch(ware)} onDecline={() => void decline(ware)} />
        ))}
      </ul>
    </Group>
  );
}
