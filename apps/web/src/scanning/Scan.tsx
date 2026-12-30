import { ScanBarcode } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { ScanSheet } from "./ScanSheet";
import { scanTexts } from "./scan.texts";
import { type ScanProps, useScanning } from "./use-scanning";

interface ScanButtonProps extends ScanProps {
  onOpen: () => void;
  /** What has gone wrong with the list, which the sheet hides. */
  children: ReactNode;
}

/** Browsers only have it on a secure address. */
const hasCamera = () => navigator.mediaDevices !== undefined;

/** Ticks off wares by their barcodes. */
export function Scan({ onOpen, children, ...props }: ScanButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  const scanning = useScanning(props);
  const { step, setStep, open } = scanning;
  const onClose = () => {
    setStep(undefined);
    // The sheet can have been opened from another sheet, or from a button that is gone.
    button.current?.focus({ preventScroll: true });
  };
  if (!hasCamera()) return null;
  return (
    <>
      <button ref={button} type="button" aria-label={scanTexts.scan} aria-haspopup="dialog" onClick={() => {
          onOpen();
          open();
        }}>
        <ScanBarcode aria-hidden="true" />
      </button>
      {step && (
        <ScanSheet key={step.kind} step={step} scanning={scanning} rows={props.rows} store={props.store} onClose={onClose}>
          {children}
        </ScanSheet>
      )}
    </>
  );
}
