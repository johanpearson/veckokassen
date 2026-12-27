import { useEffect, useRef, useState } from "react";
import { icons } from "../home/icons";
import { barcodeDetector } from "./barcode-detector";
import { ScanSheet } from "./ScanSheet";
import { scanTexts } from "./scan.texts";
import { type ScanProps, useScanning } from "./use-scanning";

/** Ticks off a ware by its barcode. Not shown where the browser cannot read barcodes. */
export function Scan(props: ScanProps) {
  const [canScan, setCanScan] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const scanning = useScanning(props, () => sheet.current?.close());
  const { step, setStep } = scanning;
  useEffect(() => void barcodeDetector().then((detector) => setCanScan(detector !== undefined)), []);
  const onClose = () => {
    setStep(undefined);
    // The sheet can have been opened from another sheet, or from a button that is gone.
    button.current?.focus({ preventScroll: true });
  };
  if (!canScan) return null;
  return (
    <>
      <button ref={button} type="button" aria-label={scanTexts.scan} aria-haspopup="dialog" onClick={() => setStep({ kind: "camera" })}>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={icons.scan} />
        </svg>
      </button>
      {step && <ScanSheet key={step.kind} ref={sheet} step={step} scanning={scanning} rows={props.rows} store={props.store} onClose={onClose} />}
    </>
  );
}
