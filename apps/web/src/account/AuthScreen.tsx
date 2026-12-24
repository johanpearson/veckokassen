import { type FormEvent, useState } from "react";
import { Page } from "../design/Page";
import { invitedWith } from "../family/family-url";
import { familyTexts } from "../family/family.texts";
import { accountTexts } from "./account.texts";
import { type AuthMode, authErrorText } from "./auth-error";
import { newPasswordError } from "./password";
import { orAfter, supabase } from "./supabase";

/** Signing in stores the session, and App then shows the next screen. */
async function authenticate(mode: AuthMode, form: HTMLFormElement): Promise<string | undefined> {
  const fields = new FormData(form);
  const credentials = { email: String(fields.get("email")).trim(), password: String(fields.get("password")) };
  if (!/^\S+@\S+$/.test(credentials.email)) return accountTexts.errors.email;
  const passwordError = mode === "signUp" ? newPasswordError(credentials.password) : undefined;
  if (passwordError) return passwordError;
  const answer = mode === "signUp" ? supabase.auth.signUp(credentials) : supabase.auth.signInWithPassword(credentials);
  const result = await orAfter(15, undefined, answer);
  if (!result) return accountTexts.errors.unreachable;
  return result.error ? authErrorText(mode, result.error) : undefined;
}

export function AuthScreen() {
  const isInvited = invitedWith() !== undefined;
  const [mode, setMode] = useState<AuthMode>(isInvited ? "signUp" : "signIn");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const isSignUp = mode === "signUp";
  const otherMode = isSignUp ? "signIn" : "signUp";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    setError(await authenticate(mode, event.currentTarget));
    setBusy(false);
  };

  return (
    <Page title={accountTexts[mode]}>
      {isInvited && <p>{familyTexts.invited.signIn}</p>}
      <form className="form" noValidate onSubmit={submit}>
        <label htmlFor="email">{accountTexts.email}</label>
        <input id="email" name="email" type="email" autoComplete="username" autoCapitalize="none" />
        <label htmlFor="password">{accountTexts.password}</label>
        <input
          key={mode}
          id="password"
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          aria-describedby={isSignUp ? "password-hint" : undefined}
        />
        {isSignUp && (
          <p id="password-hint" className="support">
            {accountTexts.passwordHint}
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button
          type="button"
          className="text-button"
          onClick={() => {
            setMode(otherMode);
            setError(undefined);
          }}
        >
          {accountTexts[otherMode]}
        </button>
        <button type="submit" className="main-button" disabled={busy}>
          {accountTexts[mode]}
        </button>
      </form>
    </Page>
  );
}
