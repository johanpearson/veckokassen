import { type AuthError, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { commonErrorText } from "../account/auth-error";
import { accountTexts } from "../account/account.texts";
import { newPasswordError } from "../account/password";
import { orAfter, signedInEmail, supabase } from "../account/supabase";
import { profileTexts } from "./profile.texts";

const { errors } = profileTexts.password;
const texts: Partial<Record<string, string>> = { invalid_credentials: errors.wrongCurrent, same_password: errors.same };
const errorText = (error: AuthError) => commonErrorText(error) ?? texts[error.code ?? ""] ?? errors.notChanged;

/** What went wrong. undefined when the password is changed. */
export async function changePassword({ current, next }: { current: string; next: string }): Promise<string | undefined> {
  const problem = newPasswordError(next);
  if (problem) return problem;
  if (!current) return errors.wrongCurrent;
  // Supabase changes the password of whoever holds the phone, so ask for the current one by signing in again.
  const signedIn = await orAfter(15, undefined, supabase.auth.signInWithPassword({ email: signedInEmail() ?? "", password: current }));
  if (!signedIn) return accountTexts.errors.unreachable;
  if (signedIn.error) return errorText(signedIn.error);
  // This also ends the account's other sessions.
  const changed = await orAfter(15, undefined, supabase.auth.updateUser({ password: next }));
  if (!changed || isAuthRetryableFetchError(changed.error)) return errors.unsure;
  return changed.error ? errorText(changed.error) : undefined;
}
