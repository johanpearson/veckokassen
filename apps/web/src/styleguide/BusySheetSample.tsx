import { useRef, useState } from "react";
import { Sheet } from "../components/Sheet";
import { sheetSampleTexts as texts } from "./component-samples.texts";

/** Pretends to save for four seconds. */
export function BusySheetSample() {
  const sheet = useRef<HTMLDialogElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  const save = () => {
    setIsBusy(true);
    setTimeout(() => {
      setIsBusy(false);
      sheet.current?.close();
    }, 4000);
  };
  return (
    <>
      <button type="button" className="sample-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {texts.busy}
      </button>
      <Sheet ref={sheet} title={texts.busyTitle} isBusy={isBusy}>
        <p>{texts.aboutBusy}</p>
        <button type="button" className="sample-button" aria-disabled={isBusy} onClick={isBusy ? undefined : save}>
          {isBusy ? texts.saving : texts.save}
        </button>
      </Sheet>
    </>
  );
}
