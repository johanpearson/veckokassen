import { useRef, useState } from "react";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { hasWaiting } from "../shopping/phone-list";
import { accountTexts } from "./account.texts";
import { stopNotices } from "../notices/phone-notices";
import { forgetHousehold } from "./forget-household";
import { orAfter, signOut } from "./supabase";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const leave = () => {
    dialog.current?.close();
    setBusy(true);
    // First, since the phone can only be taken away by someone who is signed in.
    void orAfter(3, undefined, stopNotices()).then(() => signOut(forgetHousehold));
  };
  const click = () => {
    if (hasWaiting()) dialog.current?.showModal();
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
