import { useRef } from "react";
import { LeavingDialog } from "./LeavingDialog";
import { leavingTexts } from "./leaving.texts";

/** For an account without a household. */
export function DeleteAccount() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="text-button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        {leavingTexts.ways.delete.name}
      </button>
      <LeavingDialog ref={dialog} step="deleteWithoutHousehold" onChanged={() => location.reload()} />
    </>
  );
}
