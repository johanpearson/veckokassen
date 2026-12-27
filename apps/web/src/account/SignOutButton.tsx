import { useRef, useState } from "react";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { forgetPhoneList, phoneList } from "../shopping/phone-list";
import { accountTexts } from "./account.texts";
import { forgetStartTab } from "./start-tab";
import { signOut } from "./supabase";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const leave = () => {
    dialog.current?.close();
    setBusy(true);
    void signOut(() => {
      forgetPhoneList();
      forgetStartTab();
    });
  };
  const click = () => {
    if (phoneList().waiting.length > 0) dialog.current?.showModal();
    else leave();
  };
  return (
    <>
      <button type="button" className="text-button" disabled={busy} onClick={click}>
        {busy ? accountTexts.signingOut : accountTexts.signOut}
      </button>
      <ConfirmDialog ref={dialog} texts={accountTexts.unsent} onConfirm={leave} />
    </>
  );
}
