import type { RefObject } from "react";
import { latestTexts } from "./latest.texts";

export interface LatestChange {
  readonly text: string;
  readonly undo?: (() => void) | undefined;
  /** When the way back is more than an undo. */
  readonly undoText?: string;
}

interface LatestProps {
  latest: LatestChange | undefined;
  isBusy?: boolean;
  /** Can get the focus from a pressed button that disappears. */
  ref?: RefObject<HTMLDivElement | null>;
}

/** Says above the tabs what has just been changed, with a way back. */
export const Latest = ({ latest, isBusy = false, ref }: LatestProps) => (
  <div ref={ref} className="latest" tabIndex={-1}>
    <output>{latest?.text}</output>
    {latest?.undo && (
      <button type="button" className="text-button" disabled={isBusy} onClick={latest.undo}>
        {latest.undoText ?? latestTexts.undo}
      </button>
    )}
  </div>
);
