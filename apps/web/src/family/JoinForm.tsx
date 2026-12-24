import { type FormEvent, useEffect, useState } from "react";
import { invitedWith } from "./family-url";
import { familyTexts } from "./family.texts";
import { join, type Refusal } from "./join";

/** Opens the app again with the household. The invite has done its work, so its address goes away. */
function openHousehold() {
  if (invitedWith() === undefined) location.reload();
  else location.replace(import.meta.env.BASE_URL);
}

export function JoinForm() {
  const [refusal, setRefusal] = useState<Refusal>();
  const [busy, setBusy] = useState(false);

  // Another invite was opened here. Only the end of the address changed, so the browser keeps the page.
  useEffect(() => {
    const loadAgain = () => location.reload();
    addEventListener("hashchange", loadAgain);
    return () => removeEventListener("hashchange", loadAgain);
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code"));
    setBusy(true);
    setRefusal(undefined);
    const reason = await join(code);
    if (!reason) return openHousehold();
    setRefusal(reason);
    setBusy(false);
  };

  return (
    <form className="form join" noValidate onSubmit={submit}>
      <label htmlFor="code">{familyTexts.code}</label>
      <input id="code" name="code" defaultValue={invitedWith()} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
      {refusal && (
        <p role="alert" className="error">
          {familyTexts.refusals[refusal]}
        </p>
      )}
      <button type="submit" className="main-button" disabled={busy}>
        {familyTexts.join}
      </button>
    </form>
  );
}
