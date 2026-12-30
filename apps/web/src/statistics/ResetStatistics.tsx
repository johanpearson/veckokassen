import { useRef, useState } from "react";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { RowContent } from "../design/RowContent";
import { resetStatistics } from "./reset-statistics";
import { statisticsTexts } from "./statistics.texts";

const { reset } = statisticsTexts;

export function ResetStatistics({ onDone }: { onDone: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<keyof typeof reset.statuses>();
  const confirm = async () => {
    // The button is not disabled, because it would lose its focus.
    if (status === "busy") return;
    setStatus("busy");
    if (!(await resetStatistics())) return setStatus("notDone");
    dialog.current?.close();
    onDone();
  };
  return (
    <>
      <button type="button" className="link-row" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <RowContent title={reset.open} />
      </button>
      <ConfirmDialog ref={dialog} texts={reset} status={status && reset.statuses[status]} isBusy={status === "busy"} onConfirm={confirm} onClose={() => setStatus(undefined)} />
    </>
  );
}
