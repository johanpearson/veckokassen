import { type FormEvent, useState } from "react";
import { signedInEmail } from "../account/supabase";
import { Surface } from "../components/Surface";
import { PlainPage } from "../design/PlainPage";
import { Tabs } from "../navigation/Tabs";
import { changePassword } from "./change-password";
import { profileUrl } from "./profile-url";
import { profileTexts } from "./profile.texts";

const texts = profileTexts.password;

export function PasswordScreen() {
  const [status, setStatus] = useState<"busy" | "changed" | { readonly problem: string }>();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // The button is not disabled, because it would lose its focus.
    if (status === "busy") return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setStatus("busy");
    const problem = await changePassword({ current: String(fields.get("current")), next: String(fields.get("next")) });
    if (!problem) form.reset();
    setStatus(problem ? { problem } : "changed");
  };
  return (
    <PlainPage title={texts.title} back={{ href: profileUrl, name: profileTexts.title }} tabs={<Tabs shown="family" />}>
      <form className="form" noValidate onSubmit={submit}>
        {/* Tells the phone's password manager which account it is. */}
        <input type="email" autoComplete="username" value={signedInEmail() ?? ""} readOnly hidden />
        <Surface look="milk" className="form-card">
          <label htmlFor="current">{texts.current}</label>
          <input id="current" name="current" type="password" autoComplete="current-password" />
          <label htmlFor="next">{texts.next}</label>
          <input id="next" name="next" type="password" autoComplete="new-password" aria-describedby="next-hint" />
          <p id="next-hint" className="support">
            {texts.hint}
          </p>
        </Surface>
        <output>{status === "changed" && texts.changed}</output>
        {typeof status === "object" && (
          <p role="alert" className="error">
            {status.problem}
          </p>
        )}
        <button type="submit" className="main-button">
          {texts.title}
        </button>
      </form>
    </PlainPage>
  );
}
