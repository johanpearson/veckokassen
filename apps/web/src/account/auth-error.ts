import { type AuthError, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { accountTexts } from "./account.texts";

const { errors } = accountTexts;
export type AuthMode = "signIn" | "signUp";

/** The same whatever was asked. undefined for the other errors. */
export function commonErrorText(error: Pick<AuthError, "name" | "status">): string | undefined {
  if (isAuthRetryableFetchError(error)) return errors.unreachable;
  return error.status === 429 ? errors.tooManyTries : undefined;
}

/** Never says whether an address has an account: every other refusal gets the same text. */
export function authErrorText(mode: AuthMode, error: Pick<AuthError, "name" | "status" | "code">): string {
  const common = commonErrorText(error);
  if (common) return common;
  if (mode === "signUp") return errors.signUpFailed;
  return error.code === "invalid_credentials" ? errors.wrongCredentials : errors.signInFailed;
}
