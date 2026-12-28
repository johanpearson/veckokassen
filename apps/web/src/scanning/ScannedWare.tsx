import { useRef } from "react";
import { latestTexts } from "../design/latest.texts";
import type { PriceSource } from "../shopping/list-stores";
import { AboutWare } from "./AboutWare";
import "../components/Surface.css";
import "./ScannedWare.css";
import { scanTexts } from "./scan.texts";
import type { Scanned } from "./use-scanning";

interface ScannedWareProps {
  latest: Scanned | undefined;
  store: PriceSource;
  onUndo: (scanned: Scanned) => void;
  onWrong: (scanned: Scanned) => void;
}

/** What was scanned last, with a way back. As tall before the first one, so that the camera stays where it is. */
export function ScannedWare({ latest, store, onUndo, onWrong }: ScannedWareProps) {
  const about = useRef<HTMLOutputElement>(null);
  return (
    <div className="scanned-ware surface-milk">
      {/* Always there, or a screen reader does not say what is put in it. */}
      <output ref={about} tabIndex={-1}>
        {latest ? <AboutWare row={latest.row} store={store} /> : <span className="support">{scanTexts.aboutCamera}</span>}
      </output>
      {latest && (
        <div className="scanned-ware-buttons">
          {!latest.row.isChecked && (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                // The button disappears, and the focus with it.
                about.current?.focus({ preventScroll: true });
                onUndo(latest);
              }}
            >
              {latestTexts.undo}
            </button>
          )}
          <button type="button" className="text-button" onClick={() => onWrong(latest)}>
            {scanTexts.wrongWare}
          </button>
        </div>
      )}
    </div>
  );
}
