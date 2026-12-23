import { type AuthError, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { accountTexts } from "./account.texts";

const { errors } = accountTexts;
export type AuthMode = "signIn" | "signUp";

/** Never says whether an address has an account: every other refusal gets the same text. */
export function authErrorText(mode: AuthMode, error: Pick<AuthError, "name" | "status" | "code">): string {
  if (isAuthRetryableFetchError(error)) return errors.unreachable;
  if (error.status === 429) return errors.tooManyTries;
  if (mode === "signUp") return errors.signUpFailed;
  return error.code === "invalid_credentials" ? errors.wrongCredentials : errors.signInFailed;
}
