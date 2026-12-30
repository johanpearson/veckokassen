import { type ReactNode, useEffect, useRef } from "react";
import { Sheet } from "../components/Sheet";
import { likelyPhone } from "../welcome/phone";
import { Camera } from "./Camera";
import { scanTexts } from "./scan.texts";
import { ScannedWare } from "./ScannedWare";
import { UnknownCode } from "./UnknownCode";
import type { ScanProps, Step, useScanning } from "./use-scanning";

interface ScanSheetProps extends Pick<ScanProps, "rows" | "store"> {
  step: Step;
  scanning: ReturnType<typeof useScanning>;
  onClose: () => void;
  children: ReactNode;
}

function contentOf({ step, scanning, rows, store, children }: Omit<ScanSheetProps, "onClose">): ReactNode {
  const { setStep, latest, newIn, scanOn, undo, putRight, read, choose, write, buyNew } = scanning;
  switch (step.kind) {
    case "camera":
      return (
        <>
          <Camera newIn={newIn} onRead={read} onProblem={(kind) => setStep({ kind })} />
          {children}
          <ScannedWare latest={latest} store={store} onUndo={undo} onWrong={putRight} />
        </>
      );
    case "denied":
      return <p>{scanTexts.aboutDenied[likelyPhone()]}</p>;
    case "noReader":
    case "broken":
      return (
        <>
          <p>{scanTexts.aboutTryAgain[step.kind]}</p>
          <button type="button" className="main-button" onClick={scanOn}>
            {scanTexts.tryAgain}
          </button>
        </>
      );
    case "storesOwn":
      return (
        <>
          <p>{scanTexts.aboutStoresOwn}</p>
          <button type="button" className="main-button" onClick={scanOn}>
            {scanTexts.scanOn}
          </button>
        </>
      );
    case "unknown":
      return <UnknownCode toBuy={rows.toBuy} store={store} onChoose={(row) => choose({ code: step.code, row })} onWrite={(text) => write({ code: step.code, text })} />;
    case "notOnList":
      return (
        <>
          <button type="button" className="main-button" onClick={() => buyNew({ code: step.code, text: step.ware })}>
            {scanTexts.addAsBought}
          </button>
          <button type="button" className="text-button" onClick={() => setStep({ kind: "unknown", code: step.code })}>
            {scanTexts.wrongWare}
          </button>
          <button type="button" className="text-button" onClick={scanOn}>
            {scanTexts.scanOn}
          </button>
        </>
      );
  }
}

/** One for each step, so that its title is read out. */
export function ScanSheet({ onClose, ...content }: ScanSheetProps) {
  const { step } = content;
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => sheet.current?.showModal(), []);
  return (
    <Sheet ref={sheet} title={step.kind === "notOnList" ? scanTexts.notOnList(step.ware) : scanTexts.titles[step.kind]} onClose={onClose}>
      {contentOf(content)}
    </Sheet>
  );
}
