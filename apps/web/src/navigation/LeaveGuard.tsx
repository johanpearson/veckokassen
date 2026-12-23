import { useEffect, useRef } from "react";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { leaveTexts } from "./leave.texts";
import { guardAgainstLeaving } from "./navigation";

/** Show it while something is not saved. While it is busy, the screen cannot be left at all. */
export function LeaveGuard({ isBusy }: { isBusy: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const goOn = useRef(() => {});
  useEffect(
    () =>
      guardAgainstLeaving((leave) => {
        if (isBusy) return;
        goOn.current = leave;
        dialog.current?.showModal();
      }),
    [isBusy],
  );
  return <ConfirmDialog ref={dialog} texts={leaveTexts} onConfirm={() => goOn.current()} />;
}
