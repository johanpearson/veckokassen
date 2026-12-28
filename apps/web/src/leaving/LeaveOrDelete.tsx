import { useRef, useState } from "react";
import { Sheet } from "../components/Sheet";
import { LeavingDialog, type Step } from "./LeavingDialog";
import { leavingTexts } from "./leaving.texts";
import type { Refusal } from "./outcome";
import { usePlace } from "./use-place";
import { Ways } from "./Ways";

export function LeaveOrDelete() {
  const sheet = useRef<HTMLDialogElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>("leave");
  const { place, load } = usePlace();
  const open = () => {
    sheet.current?.showModal();
    void load();
  };
  const ask = (chosen: Step) => {
    sheet.current?.close();
    setStep(chosen);
    dialog.current?.showModal();
  };
  const showChanged = (refusal: Refusal) => {
    if (refusal === "last") return setStep((asked) => (asked === "leave" ? "leaveAlone" : "deleteAlone"));
    dialog.current?.close();
    open();
  };
  return (
    <>
      <button type="button" className="text-button" aria-haspopup="dialog" onClick={open}>
        {leavingTexts.open}
      </button>
      <Sheet ref={sheet} title={leavingTexts.title}>
        <Ways place={place} onChoose={ask} />
      </Sheet>
      <LeavingDialog ref={dialog} step={step} onChanged={showChanged} />
    </>
  );
}
