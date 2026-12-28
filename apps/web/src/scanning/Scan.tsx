import { type ReactNode, useEffect, useRef, useState } from "react";
import { icons } from "../home/icons";
import { barcodeDetector } from "./barcode-detector";
import { ScanSheet } from "./ScanSheet";
import { scanTexts } from "./scan.texts";
import { type ScanProps, useScanning } from "./use-scanning";

interface Props extends ScanProps {
  onOpen: () => void;
  /** What has gone wrong with the list, which the sheet hides. */
  children: ReactNode;
}

/** Ticks off wares by their barcodes. Not shown where the browser cannot read barcodes. */
export function Scan({ onOpen, children, ...props }: Props) {
  const [canScan, setCanScan] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const scanning = useScanning(props);
  const { step, setStep, open } = scanning;
  useEffect(() => void barcodeDetector().then((detector) => setCanScan(detector !== undefined)), []);
  const onClose = () => {
    setStep(undefined);
    // The sheet can have been opened from another sheet, or from a button that is gone.
    button.current?.focus({ preventScroll: true });
  };
  if (!canScan) return null;
  return (
    <>
      <button ref={button} type="button" aria-label={scanTexts.scan} aria-haspopup="dialog" onClick={() => {
          onOpen();
          open();
        }}>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={icons.scan} />
        </svg>
      </button>
      {step && (
        <ScanSheet key={step.kind} ref={sheet} step={step} scanning={scanning} rows={props.rows} store={props.store} onClose={onClose}>
          {children}
        </ScanSheet>
      )}
    </>
  );
}
