import { type ReactNode, type RefObject, useEffect } from "react";
import { Sheet } from "../components/Sheet";
import { Camera } from "./Camera";
import { scanTexts } from "./scan.texts";
import { UnknownCode } from "./UnknownCode";
import type { ScanProps, Step, useScanning } from "./use-scanning";

interface ScanSheetProps extends Pick<ScanProps, "rows" | "store"> {
  ref: RefObject<HTMLDialogElement | null>;
  step: Step;
  scanning: ReturnType<typeof useScanning>;
  onClose: () => void;
}

function contentOf({ step, scanning, rows, store }: Omit<ScanSheetProps, "ref" | "onClose">): ReactNode {
  const { setStep, read, choose, write, buyNew } = scanning;
  switch (step.kind) {
    case "camera":
      return <Camera onRead={read} onProblem={(kind) => setStep({ kind })} />;
    case "denied":
      return <p>{scanTexts.aboutDenied}</p>;
    case "broken":
      return <p>{scanTexts.aboutBroken}</p>;
    case "storesOwn":
      return <p>{scanTexts.aboutStoresOwn}</p>;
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
        </>
      );
  }
}

/** One for each step, so that its title is read out. */
export function ScanSheet({ ref, onClose, ...content }: ScanSheetProps) {
  const { step } = content;
  useEffect(() => ref.current?.showModal(), [ref]);
  return (
    <Sheet ref={ref} title={step.kind === "notOnList" ? scanTexts.notOnList(step.ware) : scanTexts.titles[step.kind]} onClose={onClose}>
      {contentOf(content)}
    </Sheet>
  );
}
