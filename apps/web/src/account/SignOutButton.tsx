import { useState } from "react";
import { accountTexts } from "./account.texts";
import { signOut } from "./supabase";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const click = () => {
    setBusy(true);
    void signOut();
  };
  return (
    <button type="button" className="text-button" disabled={busy} onClick={click}>
      {busy ? accountTexts.signingOut : accountTexts.signOut}
    </button>
  );
}
